import type { CurriculumSummary, ValidationIssue } from '../../types/curriculum'

export function SummaryCards({ summary, issues }: { summary: CurriculumSummary; issues: ValidationIssue[] }) {
  const errors = issues.filter((i) => i.severity === 'error').length
  const warnings = issues.filter((i) => i.severity === 'warning').length
  const items: Array<[string, number, string]> = [
    ['단과대', summary.colleges, 'text-gnu-blue'],
    ['학부(과)', summary.departments, 'text-gnu-blue'],
    ['모듈', summary.modules, 'text-gnu-blue'],
    ['교과목', summary.courses, 'text-gnu-blue'],
    ['오류', errors, errors ? 'text-red-600 dark:text-red-400' : 'text-gnu-teal'],
    ['경고', warnings, warnings ? 'text-amber-600 dark:text-amber-400' : 'text-gnu-teal'],
  ]
  return (
    <dl className="grid grid-cols-3 gap-3 sm:grid-cols-6">
      {items.map(([label, value, tone]) => (
        <div key={label} className="rounded-lg border border-ui-line bg-ui-surface p-3">
          <dt className="text-xs text-ui-ink-muted">{label}</dt>
          <dd className={`text-2xl font-extrabold ${tone}`}>{value}</dd>
        </div>
      ))}
      <p className="col-span-full -mt-1 text-xs text-ui-ink-muted">
        교과목은 학과 안에서 중복을 뺀 수이며, 모듈별 편성 건수는 {summary.placements}건입니다.
      </p>
    </dl>
  )
}
