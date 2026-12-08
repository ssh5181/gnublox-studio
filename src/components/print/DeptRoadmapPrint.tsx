import type { CSSProperties } from 'react'
import type { Department } from '../../types/curriculum'
import { STANDARD_CATEGORIES } from '../../types/curriculum'
import { departmentRoadmap, flowSegment } from '../../utils/roadmap'
import { DeptHeader } from './DeptHeader'
import { CAREER_HEX, CATEGORY_HEX } from './printColors'
import type { PrintMeta } from './printTypes'

/** 유효폭 186mm = 모듈 헤더 32mm + 학기 매트릭스 126mm + 진출분야 28mm */
const HEADER_MM = 32
const MATRIX_MM = 126
const DEST_MM = 28

/**
 * 학과 Part 2 — 이수체계도 로드맵 (새 페이지에서 시작).
 * 모듈 1개 = 1행(break-inside: avoid), 학기 머리글(thead)은 다음 쪽에서 반복된다.
 * 5·6학년 과목이 있으면 학기 컬럼이 10·12개로 늘어난다.
 */
export function DeptRoadmapPrint({ dept, meta }: { dept: Department; meta: PrintMeta }) {
  const { columns, rows } = departmentRoadmap(dept)
  const colMm = MATRIX_MM / columns.length
  const years = [...new Set(columns.map((c) => c.year))]
  const density = columns.length > 10 ? 'p-roadmap--12' : columns.length > 8 ? 'p-roadmap--10' : ''

  return (
    <section className="print-page p-dept" data-dept={dept.id}>
      <DeptHeader dept={dept} meta={meta} part="Part 2 · 이수체계도 로드맵" />
      {/* 범례는 표 위에 둔다: 표 아래에 두면 모듈이 많을 때 범례만 다음 쪽으로 넘어간다 */}
      <div className="p-legend p-legend--top" aria-label="범례">
        {STANDARD_CATEGORIES.map((k) => (
          <span key={k}>
            <i className="p-bar" style={{ background: CATEGORY_HEX[k] }} />
            {k}
          </span>
        ))}
        <span><span className="p-tag p-tag--new">신설</span> 신설</span>
        <span><span className="p-tag p-tag--core">핵심</span> 모듈 내 우선 이수</span>
        <span><span className="p-shared">↔</span> 공통 편성</span>
        <span className="p-legend__sep" />
        {(['연구', '취업', '창업'] as const).map((k) => (
          <span key={k}>
            <i className="p-dot" style={{ background: CAREER_HEX[k] }} />
            {k}
          </span>
        ))}
      </div>
      <table className={`p-roadmap ${density}`} style={{ '--p-col': `${colMm}mm` } as CSSProperties}>
        <colgroup>
          <col style={{ width: `${HEADER_MM}mm` }} />
          {columns.map((c) => (
            <col key={c.label} style={{ width: `${colMm}mm` }} />
          ))}
          <col style={{ width: `${DEST_MM}mm` }} />
        </colgroup>
        <thead>
          <tr className="p-roadmap__years">
            <th rowSpan={2}>모듈</th>
            {years.map((y) => (
              <th key={y} colSpan={2}>
                {y}학년
              </th>
            ))}
            <th rowSpan={2}>진출분야</th>
          </tr>
          <tr className="p-roadmap__semesters">
            {columns.map((c) => (
              <th key={c.label}>{c.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const m = row.module
            const color = CAREER_HEX[m.career]
            const short = m.minCredits > 0 && m.totalCredits < m.minCredits
            return (
              <tr key={m.code} className="avoid-break" style={{ '--p-career': color } as CSSProperties}>
                <th scope="row" className="p-roadmap__module">
                  <div className="p-roadmap__code">{m.code}</div>
                  <div className="p-roadmap__name">{m.name}</div>
                  <div className="p-roadmap__meta">
                    <span className={`p-tag ${m.kind === '필수' ? 'p-tag--required' : 'p-tag--outline'}`}>{m.kind}</span>
                    <span>
                      {m.minCredits}/<b className={short ? 'p-warn' : ''}>{m.totalCredits}</b>학점
                    </span>
                  </div>
                </th>
                {columns.map((c) => {
                  const seg = flowSegment(row, c.index)
                  return (
                    <td key={c.label} className={`p-roadmap__cell p-flow--${seg}`}>
                      {row.cells[c.index].map(({ course, bothSemesters }) => (
                        <div
                          key={course.key}
                          className={`p-block ${c.index > row.firstCol ? 'p-block--arrow' : ''}`}
                          style={{ borderLeftColor: CATEGORY_HEX[course.category] }}
                        >
                          <div className="p-block__name">{course.name}</div>
                          <div className="p-block__meta">
                            <span>{course.credits}학점</span>
                            {bothSemesters && <span>1·2학기</span>}
                            {course.isNew && <span className="p-tag p-tag--new">신설</span>}
                            {course.isCoreInModule && <span className="p-tag p-tag--core">핵심</span>}
                            {course.sharedModuleCodes.length > 0 && <span className="p-shared">↔</span>}
                          </div>
                        </div>
                      ))}
                    </td>
                  )
                })}
                <td className={`p-roadmap__dest ${row.firstCol >= 0 ? 'p-flow--arrive' : ''}`}>
                  <div className="p-dest-card">{m.destination || '—'}</div>
                  {row.unplaced.length > 0 && (
                    <div className="p-roadmap__anytime">
                      전학년: {row.unplaced.map((u) => u.name).join(', ')}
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
