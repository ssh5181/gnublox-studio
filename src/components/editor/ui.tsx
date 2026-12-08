/** 입력 화면 공용 표시 요소 */
export function Notice({ tone, children }: { tone: 'ok' | 'error'; children: string }) {
  return (
    <p
      role={tone === 'error' ? 'alert' : 'status'}
      className={`mt-3 rounded-lg px-3 py-2 text-sm font-semibold ${
        tone === 'ok' ? 'bg-gnu-teal/10 text-gnu-teal' : 'bg-red-500/10 text-red-600 dark:text-red-400'
      }`}
    >
      {children}
    </p>
  )
}

export function CountBadge({ n, tone }: { n: number; tone: 'error' | 'warning' }) {
  if (!n) return <span className="text-ui-ink-muted">–</span>
  return (
    <span className={`rounded px-1.5 py-0.5 text-xs font-bold text-white ${tone === 'error' ? 'bg-red-600' : 'bg-amber-500'}`}>{n}</span>
  )
}
