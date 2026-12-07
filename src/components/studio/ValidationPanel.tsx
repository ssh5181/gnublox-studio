import { useMemo, useState } from 'react'
import type { IssueSeverity, IssueType, ValidationIssue } from '../../types/curriculum'

const TYPE_LABEL: Record<IssueType, string> = {
  'missing-column': '컬럼 누락',
  'missing-value': '값 누락',
  'invalid-number': '숫자 오류',
  'invalid-value': '형식 오류',
  'module-info-mismatch': '모듈 정보 불일치',
  'credit-shortage': '학점 미달',
  'semester-bottleneck': '학기 병목',
}

const SEVERITY_STYLE: Record<IssueSeverity, string> = {
  error: 'bg-red-600 text-white',
  warning: 'bg-amber-500 text-white',
  info: 'bg-gnu-grey text-white',
}

const SEVERITY_LABEL: Record<IssueSeverity, string> = { error: '오류', warning: '경고', info: '정보' }

type Filter = 'all' | IssueSeverity

export function ValidationPanel({ issues }: { issues: ValidationIssue[] }) {
  const [filter, setFilter] = useState<Filter>('all')
  const [type, setType] = useState<IssueType | 'all'>('all')

  const typeCounts = useMemo(() => {
    const m = new Map<IssueType, number>()
    for (const i of issues) m.set(i.type, (m.get(i.type) ?? 0) + 1)
    return m
  }, [issues])

  const visible = issues.filter((i) => (filter === 'all' || i.severity === filter) && (type === 'all' || i.type === type))
  const count = (s: IssueSeverity) => issues.filter((i) => i.severity === s).length

  const chip = (active: boolean) =>
    `rounded-full border px-2.5 py-1 text-xs font-semibold ${
      active ? 'border-gnu-blue bg-gnu-blue text-white' : 'border-ui-line hover:bg-ui-hover'
    }`

  return (
    <section className="rounded-xl border border-ui-line bg-ui-surface p-4">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="mr-2 text-lg font-bold">진단 결과</h2>
        {(['all', 'error', 'warning'] as const).map((f) => (
          <button key={f} type="button" className={chip(filter === f)} onClick={() => setFilter(f)}>
            {f === 'all' ? `전체 ${issues.length}` : `${SEVERITY_LABEL[f]} ${count(f)}`}
          </button>
        ))}
        {typeCounts.size > 1 && (
          <select
            value={type}
            onChange={(e) => setType(e.target.value as IssueType | 'all')}
            className="ml-auto rounded border border-ui-line bg-ui-surface px-2 py-1 text-xs"
            aria-label="진단 유형"
          >
            <option value="all">모든 유형</option>
            {[...typeCounts].map(([t, n]) => (
              <option key={t} value={t}>
                {TYPE_LABEL[t]} ({n})
              </option>
            ))}
          </select>
        )}
      </div>

      {issues.length === 0 ? (
        <p className="mt-3 text-sm font-semibold text-gnu-teal">✓ 발견된 문제가 없습니다.</p>
      ) : (
        <ul className="mt-3 max-h-80 divide-y divide-ui-line overflow-auto text-sm">
          {visible.map((i, idx) => (
            <li key={idx} className="flex items-start gap-2 py-2">
              <span className={`mt-0.5 shrink-0 rounded px-1.5 py-0.5 text-[11px] font-bold ${SEVERITY_STYLE[i.severity]}`}>
                {SEVERITY_LABEL[i.severity]}
              </span>
              <span className="shrink-0 rounded border border-ui-line px-1.5 py-0.5 text-[11px]">{TYPE_LABEL[i.type]}</span>
              <span className="min-w-0">
                {i.message}
                {(i.department || i.rowNumber) && (
                  <span className="ml-1 text-xs text-ui-ink-muted">
                    {[i.department, i.moduleCode, i.rowNumber && `${i.rowNumber}행`].filter(Boolean).join(' · ')}
                  </span>
                )}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
