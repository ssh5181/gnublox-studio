import { createContext, useContext } from 'react'
import type { CurriculumData } from '../types/curriculum'

export interface CurriculumState {
  data: CurriculumData
  /** 서버 공개본 확인을 마쳤는지 (실패해도 true) */
  ready: boolean
  /** 공개 직후 최신 데이터 다시 받기 */
  reload: () => Promise<void>
}

export const CurriculumContext = createContext<CurriculumState | null>(null)

export function useCurriculum(): CurriculumState {
  const v = useContext(CurriculumContext)
  if (!v) throw new Error('CurriculumProvider 안에서 써야 합니다.')
  return v
}
