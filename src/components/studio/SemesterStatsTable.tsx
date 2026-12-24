import type { DepartmentStats, SemesterStat } from '../../types/curriculum'
import { overCategories } from '../../utils/validator'

interface Props {
  stats: DepartmentStats[]
  courseLimit: number
  creditLimit: number
}

/** 학과별 학기 개설 과목 수 / 학점 통계표. 전필·전선 중 하나라도 기준 이상인 학기는 병목으로 강조한다. */
export function SemesterStatsTable({ stats, courseLimit, creditLimit }: Props) {
  if (stats.length === 0) return null
  const over = (s: SemesterStat) => overCategories(s, { bottleneckCourseCount: courseLimit, bottleneckCredits: creditLimit })
  const maxCredits = Math.max(creditLimit, ...stats.flatMap((d) => d.bySemester.map((s) => s.credits)))

  return (
    <section className="rounded-xl border border-ui-line bg-ui-surface p-4">
      <div className="flex flex-wrap items-baseline gap-2">
        <h2 className="text-lg font-bold">학기별 개설 통계</h2>
        <p className="text-xs text-ui-ink-muted">
          학과 안 중복 제거 과목 기준 · 양학기 과목은 두 학기에 모두 집계 · 병목 기준은 전필 {creditLimit}학점 이상, 전선 {courseLimit}과목 또는 {creditLimit}학점 이상 (개설 가능, 학생 부담 확인)
        </p>
      </div>
      <div className="mt-3 space-y-5 overflow-x-auto">
        {stats.map((dept) => (
          <div key={dept.departmentId}>
            <h3 className="text-sm font-bold">
              <span className="text-ui-ink-muted">{dept.college} ›</span> {dept.department}
            </h3>
            <table className="mt-2 w-full min-w-[560px] table-fixed border-collapse text-center text-xs">
              <thead>
                <tr>
                  <th className="w-16 border-b border-ui-line py-1 text-left font-semibold text-ui-ink-muted">학기</th>
                  {dept.bySemester.map((s) => (
                    <th key={s.label} className="border-b border-ui-line py-1 font-semibold">
                      {s.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="py-1 text-left text-ui-ink-muted">분포</td>
                  {dept.bySemester.map((s) => {
                    const hot = over(s).length > 0
                    return (
                      <td key={s.label} className="h-16 px-1 align-bottom">
                        <div
                          className={`mx-auto w-5 rounded-t ${hot ? 'bg-amber-500' : 'bg-gnu-blue'}`}
                          style={{ height: `${Math.max(s.credits ? 6 : 0, (s.credits / maxCredits) * 56)}px` }}
                          title={`${s.label}: 전필 ${s.byCategory.전필.credits}학점, 전선 ${s.byCategory.전선.credits}학점`}
                        />
                      </td>
                    )
                  })}
                </tr>
                {(['전필', '전선'] as const).map((k) => (
                  <tr key={k}>
                    <td className="py-1 text-left text-ui-ink-muted">{k}</td>
                    {dept.bySemester.map((s) => {
                      const load = s.byCategory[k]
                      return (
                        <td key={s.label} className={`py-1 ${over(s).includes(k) ? 'font-bold text-amber-600 dark:text-amber-400' : ''}`}>
                          {load.courseCount ? (
                            <>
                              {load.courseCount}과목
                              <br />
                              {load.credits}학점
                            </>
                          ) : (
                            '–'
                          )}
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}
      </div>
    </section>
  )
}
