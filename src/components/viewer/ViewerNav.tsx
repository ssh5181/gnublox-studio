import { useMemo, useState } from 'react'
import { NavLink } from 'react-router-dom'
import type { CurriculumData } from '../../types/curriculum'
import { searchCurriculum } from '../../utils/viewer'
import { deptPath } from './viewerTypes'
import { Jinu } from '../common/Jinu'

interface Props {
  data: CurriculumData
  activeDeptId?: string
  onNavigate?: () => void
}

const item = ({ isActive }: { isActive: boolean }) =>
  `block rounded-md px-2.5 py-1.5 text-sm ${isActive ? 'bg-gnu-blue font-bold text-white' : 'hover:bg-ui-hover'}`

function Highlight({ text, query }: { text: string; query: string }) {
  const q = query.trim()
  const i = q ? text.toLowerCase().indexOf(q.toLowerCase()) : -1
  if (i < 0) return <>{text}</>
  return (
    <>
      {text.slice(0, i)}
      <mark className="rounded bg-gnu-gold/35 px-0.5 text-inherit">{text.slice(i, i + q.length)}</mark>
      {text.slice(i + q.length)}
    </>
  )
}

/** 검색창 + 단과대 › 학과 트리 */
export function ViewerNav({ data, activeDeptId, onNavigate }: Props) {
  const [query, setQuery] = useState('')
  const hits = useMemo(() => searchCurriculum(data, query), [data, query])
  const activeCollege = data.colleges.find((c) => c.departments.some((d) => d.id === activeDeptId))?.name

  return (
    <nav aria-label="학과 찾기" className="space-y-3">
      <div className="relative">
        <svg viewBox="0 0 20 20" className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ui-ink-muted" aria-hidden>
          <path fill="currentColor" d="M8.5 2a6.5 6.5 0 0 1 5.2 10.4l3.9 3.9a1 1 0 0 1-1.4 1.4l-3.9-3.9A6.5 6.5 0 1 1 8.5 2Zm0 2a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9Z" />
        </svg>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="학과·모듈·교과목·진출분야"
          aria-label="학과·모듈·교과목·진출분야 검색"
          className="w-full rounded-lg border border-ui-line bg-ui-surface py-2 pl-8 pr-2 text-sm outline-none placeholder:text-ui-ink-muted focus:border-gnu-blue focus:ring-2 focus:ring-gnu-blue/25"
        />
      </div>

      {query.trim() ? (
        <div aria-live="polite">
          <p className="px-1 text-xs text-ui-ink-muted">검색 결과 {hits.length}개 학과</p>
          <ul className="mt-1 space-y-1">
            {hits.map((h) => (
              <li key={h.dept.id}>
                <NavLink to={deptPath(h.dept.id)} onClick={onNavigate} className={item}>
                  <span className="font-semibold">
                    <Highlight text={h.dept.name} query={query} />
                  </span>
                  <span className="ml-1 text-[11px] opacity-70">{h.dept.college}</span>
                  {h.reasons.filter((r) => r !== '학과').map((r) => (
                    <span key={r} className="mt-0.5 block truncate text-[12px] opacity-80">
                      <Highlight text={r} query={query} />
                    </span>
                  ))}
                </NavLink>
              </li>
            ))}
          </ul>
          {hits.length === 0 && (
            <div className="flex flex-col items-center px-2 py-5 text-center">
              <Jinu pose="search" className="h-20 w-20 object-contain" />
              <p className="mt-2 text-sm font-semibold">일치하는 학과가 없습니다.</p>
              <p className="mt-1 text-xs leading-relaxed text-ui-ink-muted">학과명, 모듈명, 교과목명, 진출 분야로 찾아보세요.</p>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-1">
          <NavLink to="/" end onClick={onNavigate} className={item}>
            처음 화면
          </NavLink>
          <NavLink to="/about" onClick={onNavigate} className={item}>
            GNUBLOX 소개 · FAQ
          </NavLink>
          <div className="pt-2">
            {data.colleges.map((college) => (
              <details key={college.name} open={data.colleges.length <= 3 || college.name === activeCollege} className="group">
                <summary className="flex cursor-pointer list-none items-center gap-1.5 rounded-md px-1.5 py-1.5 text-sm font-bold hover:bg-ui-hover">
                  <span className="text-[10px] text-ui-ink-muted transition group-open:rotate-90">▶</span>
                  {college.name}
                  <span className="ml-auto text-xs font-normal text-ui-ink-muted">{college.departments.length}</span>
                </summary>
                <ul className="ml-3 border-l border-ui-line pl-2">
                  {college.departments.map((d) => (
                    <li key={d.id}>
                      <NavLink to={deptPath(d.id)} onClick={onNavigate} className={item}>
                        {d.name}
                      </NavLink>
                    </li>
                  ))}
                </ul>
              </details>
            ))}
          </div>
        </div>
      )}
    </nav>
  )
}
