import type { ReactNode } from 'react'

type Tone = 'blue' | 'gold' | 'grey' | 'teal' | 'outline'

const TONE: Record<Tone, string> = {
  blue: 'bg-gnu-blue text-white',
  gold: 'bg-gnu-gold text-white',
  grey: 'bg-gnu-grey text-white',
  teal: 'bg-gnu-teal text-white',
  outline: 'border border-ui-line text-ui-ink bg-ui-surface',
}

export function Badge({ tone = 'outline', children, className = '' }: { tone?: Tone; children: ReactNode; className?: string }) {
  return (
    <span className={`inline-flex items-center rounded px-1.5 py-0.5 text-[11px] font-semibold leading-none ${TONE[tone]} ${className}`}>
      {children}
    </span>
  )
}
