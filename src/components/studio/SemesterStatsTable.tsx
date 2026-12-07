import type { DepartmentStats } from '../../types/curriculum'

interface Props {
  stats: DepartmentStats[]
  courseLimit: number
  creditLimit: number
}

/** 학과별 학기 개설 과목 수 / 학점 통계표. 기준 이상 학기는 병목으로 강조한다. */
export function SemesterStatsTable({ stats, courseLimit, creditLimit }: Props) {
  if (stats.length === 0) return null
  const maxCredits = Math.max(creditLimit, ...stats.flatMap((d) => d.bySemester.map((s) => s.credits)))

  return (
    <section className="rounded-xl border border-ui-line bg-ui-surface p-4">
      <div className="flex flex-wrap items-baseline gap-2">
        <h2 className="text-lg font-bold">학기별 개설 통계</h2>
        <p className="text-xs text-ui-ink-muted">
          학과 안 중복 제거 과목 기준 · 양학기 과목은 두 학기에 모두 집계 · 병목 기준 {courseLimit}과목 또는 {creditLimit}학점 이상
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
                    const hot = s.courseCount >= courseLimit || s.credits >= creditLimit
                    return (
                      <td key={s.label} className="h-16 px-1 align-bottom">
                        <div
                          className={`mx-auto w-5 rounded-t ${hot ? 'bg-amber-500' : 'bg-gnu-blue'}`}
                          style={{ height: `${Math.max(s.credits ? 6 : 0, (s.credits / maxCredits) * 56)}px` }}
                          title={`${s.label}: ${s.courseCount}과목 ${s.credits}학점`}
                        />
                      </td>
                    )
                  })}
                </tr>
                <tr>
                  <td className="py-1 text-left text-ui-ink-muted">과목</td>
                  {dept.bySemester.map((s) => (
                    <td key={s.label} className={s.courseCount >= courseLimit ? 'font-bold text-amber-600 dark:text-amber-400' : ''}>
                      {s.courseCount || '–'}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-1 text-left text-ui-ink-muted">학점</td>
                  {dept.bySemester.map((s) => (
                    <td key={s.label} className={s.credits >= creditLimit ? 'font-bold text-amber-600 dark:text-amber-400' : ''}>
                      {s.credits || '–'}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        ))}
      </div>
    </section>
  )
}
