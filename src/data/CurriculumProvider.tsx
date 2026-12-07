import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { editorApi } from '../editor/editorApi'
import type { CurriculumData } from '../types/curriculum'
import { CurriculumContext } from './curriculumContext'
import { publishedCurriculum } from './index'

/**
 * 공개 데이터: 먼저 빌드에 들어 있는 JSON으로 바로 그리고, 서버(/api/curriculum)에 더 최신 공개본이 있으면 바꿔 끼운다.
 * 서버가 없는 정적 호스팅에서도 내장 JSON으로 그대로 동작한다.
 */
export function CurriculumProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<CurriculumData>(publishedCurriculum)
  const [ready, setReady] = useState(false)

  const load = useCallback(
    (fresh: boolean) =>
      editorApi
        .curriculum(fresh)
        .then((next) => {
          if (next && Array.isArray(next.colleges)) setData(next)
        })
        // API가 없으면(정적 호스팅) 내장 데이터 유지
        .catch(() => undefined),
    [],
  )

  useEffect(() => {
    let alive = true
    editorApi
      .curriculum(false)
      .then((next) => alive && Array.isArray(next?.colleges) && setData(next))
      .catch(() => undefined)
      .finally(() => alive && setReady(true))
    return () => {
      alive = false
    }
  }, [])

  const value = useMemo(() => ({ data, ready, reload: () => load(true) }), [data, ready, load])
  return <CurriculumContext.Provider value={value}>{children}</CurriculumContext.Provider>
}
