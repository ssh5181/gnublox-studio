import { Badge } from '../common/Badge'
import { formatOpenTerm } from '../../utils/openTerm'
import { CareerTag } from '../common/CareerTag'
import { CAREER_COLOR } from '../common/careerColors'
import { CATEGORY_COLOR, CATEGORY_LABEL } from '../common/categoryColors'
import type { Course, Department, ValidationIssue } from '../../types/curriculum'

interface Props {
  departments: Department[]
  issues: ValidationIssue[]
  showDiagnostics: boolean
}

const when = (c: Course) =>
  c.year === '전학년' ? '전학년' : c.semesters.length ? c.semesters.map((s) => `${c.year}-${s}`).join('·') : `${c.year}학년`

/** 학과별 모듈 구성 미리보기. 진단 오버레이를 켜면 학점 미달 모듈과 병목 학기 과목을 강조한다. */
export function DeptPreview({ departments, issues, showDiagnostics }: Props) {
  return (
    <section className="space-y-4">
      {departments.length === 0 && <p className="text-sm text-ui-ink-muted">출력할 학과를 선택하세요.</p>}
      {departments.map((dept) => {
        const deptIssues = issues.filter((i) => i.department === dept.name && i.college === dept.college)
        const shortage = new Set(deptIssues.filter((i) => i.type === 'credit-shortage').map((i) => i.moduleCode))
        // 기준을 넘은 이수구분의 과목만 강조한다 ('2-1 전필')
        const hotSlots = new Set(
          deptIssues.flatMap((i) => (i.overCategories ?? []).map((k) => `${i.semesterLabel} ${k}`)),
        )
        const careers = dept.modules.reduce<Record<string, number>>((acc, m) => ({ ...acc, [m.career]: (acc[m.career] ?? 0) + 1 }), {})
        return (
          <article key={dept.id} className="rounded-xl border border-ui-line bg-ui-surface p-4">
            <header className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-ui-ink-muted">{dept.college} ›</span>
              <h3 className="text-base font-extrabold">{dept.name}</h3>
              <span className="ml-auto flex gap-1">
                {Object.entries(careers).map(([career, n]) => (
                  <Badge key={career} tone="outline">
                    <span className="mr-1 inline-block h-2 w-2 rounded-full" style={{ background: CAREER_COLOR[career as keyof typeof CAREER_COLOR] }} />
                    {career} {n}
                  </Badge>
                ))}
              </span>
            </header>
            <div className="mt-3 grid gap-3 md:grid-cols-2">
              {dept.modules.map((m) => {
                const short = showDiagnostics && shortage.has(m.code)
                return (
                  <div
                    key={m.code}
                    className={`overflow-hidden rounded-lg border ${short ? 'border-red-500 ring-2 ring-red-500/40' : 'border-ui-line'}`}
                  >
                    <div className="flex items-center gap-2 border-l-4 px-3 py-2" style={{ borderLeftColor: CAREER_COLOR[m.career], background: 'var(--ui-hover)' }}>
                      <CareerTag career={m.career} />
                      <b>{m.code}</b>
                      <span className="truncate">{m.name}</span>
                      <span className="ml-auto shrink-0 text-xs">
                        <Badge tone={m.kind === '필수' ? 'blue' : 'outline'}>{m.kind}</Badge>
                      </span>
                    </div>
                    <div className="px-3 py-2">
                      <div className="flex items-center gap-2 text-xs text-ui-ink-muted">
                        <span>
                          최소 {m.minCredits} / 편성 {m.totalCredits}학점
                        </span>
                        {m.openTerm && <span>{formatOpenTerm(m.openTerm)} 개설</span>}
                        {m.seq !== undefined && <span>모듈연번 {m.seq}</span>}
                        {short && <span className="diagnostic-overlay font-bold text-red-600 dark:text-red-400">학점 미달</span>}
                      </div>
                      <ul className="mt-1.5 space-y-1 text-sm">
                        {m.courses.map((c) => {
                          const hot = showDiagnostics && typeof c.year === 'number' && c.semesters.some((s) => hotSlots.has(`${c.year}-${s} ${c.category}`))
                          return (
                            <li key={c.key} className={`flex items-center gap-2 rounded px-1 ${hot ? 'diagnostic-overlay bg-amber-500/15' : ''}`}>
                              <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: CATEGORY_COLOR[c.category] }} title={CATEGORY_LABEL[c.category]} />
                              <span className="truncate">{c.name}</span>
                              {c.isNew && <Badge tone="gold">신설</Badge>}
                              {c.isCoreInModule && <Badge tone="blue">핵심</Badge>}
                              {c.sharedModuleCodes.length > 0 && (
                                <span className="text-[11px] text-gnu-blue" title="같은 학과의 다른 모듈에도 편성된 과목">
                                  ↔ {c.sharedModuleCodes.join(', ')}
                                </span>
                              )}
                              <span className="ml-auto shrink-0 text-xs text-ui-ink-muted">
                                {c.category} · {c.credits}학점 · {when(c)}
                              </span>
                            </li>
                          )
                        })}
                      </ul>
                      {m.destination && <p className="mt-2 text-xs"><b>진출분야</b> {m.destination}</p>}
                    </div>
                  </div>
                )
              })}
            </div>
          </article>
        )
      })}
    </section>
  )
}
