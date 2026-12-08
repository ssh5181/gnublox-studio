import type { Course, Department } from '../../types/curriculum'
import { STANDARD_CATEGORIES } from '../../types/curriculum'
import { formatOpenTerm } from '../../utils/openTerm'
import { DeptHeader } from './DeptHeader'
import { CAREER_HEX, CATEGORY_HEX } from './printColors'
import type { PrintMeta } from './printTypes'

const semesterText = (c: Course) => {
  if (c.year === '전학년') return '전학년'
  if (c.semesters.length === 0) return `${c.year}학년`
  return c.semesters.map((s) => `${c.year}-${s}`).join(', ')
}

/** 학년·학기 순 정렬 (전학년은 뒤로) */
const order = (c: Course) => (typeof c.year === 'number' ? c.year * 10 + (c.semesters[0] ?? 0) : 99)

/**
 * 학과 Part 1 — 모듈 구성 및 설명.
 * 모듈 한 개 = 표의 한 행이며 break-inside: avoid로 페이지 경계에서 잘리지 않는다.
 * 표 머리글(thead)은 다음 페이지에서 반복된다.
 */
export function DeptModuleTable({ dept, meta }: { dept: Department; meta: PrintMeta }) {
  return (
    <section className="print-page p-dept" data-dept={dept.id}>
      <DeptHeader dept={dept} meta={meta} part="Part 1 · 모듈 구성 및 설명" />
      <div className="p-legend p-legend--top" aria-label="범례">
        {STANDARD_CATEGORIES.map((k) => (
          <span key={k}>
            <i className="p-dot" style={{ background: CATEGORY_HEX[k] }} />
            {k}
          </span>
        ))}
        <span><span className="p-tag p-tag--new">신설</span> 신설 교과목</span>
        <span><span className="p-tag p-tag--core">핵심</span> 모듈 내 우선 이수</span>
        <span><span className="p-shared">↔ 코드</span> 다른 모듈과 공통 편성</span>
      </div>
      <table className="p-module-table">
        <colgroup>
          <col style={{ width: '44mm' }} />
          <col style={{ width: '86mm' }} />
          <col style={{ width: '56mm' }} />
        </colgroup>
        <thead>
          <tr>
            <th>모듈 정보</th>
            <th>구성 교과목</th>
            <th>모듈 설명 및 진출분야</th>
          </tr>
        </thead>
        <tbody>
          {dept.modules.map((m) => {
            const color = CAREER_HEX[m.career]
            const courses = [...m.courses].sort((a, b) => order(a) - order(b))
            const short = m.minCredits > 0 && m.totalCredits < m.minCredits
            return (
              <tr key={m.code} className="avoid-break">
                <td className="p-module-info" style={{ borderLeftColor: color }}>
                  <div className="p-module-info__code" style={{ color }}>
                    {m.code}
                  </div>
                  <div className="p-module-info__tags">
                    <span className="p-tag" style={{ background: color }}>{m.career}</span>
                    <span className={`p-tag ${m.kind === '필수' ? 'p-tag--required' : 'p-tag--outline'}`}>{m.kind}</span>
                  </div>
                  <div className="p-module-info__name">{m.name}</div>
                  <div className="p-module-info__credits">
                    인증 <b>{m.minCredits}</b> / 편성 <b className={short ? 'p-warn' : ''}>{m.totalCredits}</b>학점
                  </div>
                  {m.openTerm && <div className="p-module-info__credits">{formatOpenTerm(m.openTerm)} 개설</div>}
                </td>
                <td className="p-courses">
                  <table>
                    <thead>
                      <tr>
                        <th>교과목명</th>
                        <th>구분</th>
                        <th>학점</th>
                        <th>학기</th>
                      </tr>
                    </thead>
                    <tbody>
                      {courses.map((c) => (
                        <tr key={c.key}>
                          <td className="p-course-name">
                            <i className="p-dot" style={{ background: CATEGORY_HEX[c.category] }} />
                            <span>
                              {c.name}
                              {c.isNew && <span className="p-tag p-tag--new">신설</span>}
                              {c.isCoreInModule && <span className="p-tag p-tag--core">핵심</span>}
                              {c.sharedModuleCodes.length > 0 && (
                                <span className="p-shared">↔ {c.sharedModuleCodes.join(', ')}</span>
                              )}
                            </span>
                          </td>
                          <td>{c.category}</td>
                          <td>{c.credits}</td>
                          <td>{semesterText(c)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </td>
                <td className="p-desc">
                  <p>{m.description}</p>
                  {m.destination && (
                    <div className="p-dest">
                      <span className="p-dest__label" style={{ background: color }}>진출분야</span>
                      <span>{m.destination}</span>
                    </div>
                  )}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </section>
  )
}
