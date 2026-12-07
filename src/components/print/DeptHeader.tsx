import type { CareerType, Department } from '../../types/curriculum'
import { CAREER_HEX } from './printColors'
import type { PrintMeta } from './printTypes'

const CAREER_ORDER: CareerType[] = ['연구', '취업', '창업', '기타']

/** 학과 페이지 상단 헤더: 단과대 › 학부(과)명, 진로별 모듈 수 */
export function DeptHeader({ dept, meta, part }: { dept: Department; meta: PrintMeta; part: string }) {
  const counts = CAREER_ORDER.map((c) => [c, dept.modules.filter((m) => m.career === c).length] as const).filter(([, n]) => n > 0)
  return (
    <header className="p-dept-header">
      <div className="p-dept-header__top">
        <span>{meta.academicYear} GNUBLOX 교육과정</span>
        <span>{part}</span>
      </div>
      <div className="p-dept-header__main">
        <div>
          <div className="p-dept-header__college">{dept.college}</div>
          <h2 className="p-dept-header__name">{dept.name}</h2>
        </div>
        <ul className="p-dept-header__careers">
          <li className="p-chip p-chip--total">모듈 {dept.modules.length}</li>
          {counts.map(([career, n]) => (
            <li key={career} className="p-chip" style={{ borderColor: CAREER_HEX[career], color: CAREER_HEX[career] }}>
              <i style={{ background: CAREER_HEX[career] }} />
              {career} {n}
            </li>
          ))}
        </ul>
      </div>
    </header>
  )
}
