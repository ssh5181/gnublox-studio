import type { Module } from '../../types/curriculum'
import { CAREER_COLOR } from '../common/careerColors'
import type { CareerFilterValue } from './viewerTypes'

const OPTIONS: CareerFilterValue[] = ['전체', '연구', '취업', '창업']

export function CareerFilter({
  modules,
  value,
  onChange,
}: {
  modules: Module[]
  value: CareerFilterValue
  onChange: (v: CareerFilterValue) => void
}) {
  return (
    <div role="radiogroup" aria-label="진로 유형 필터" className="flex flex-wrap gap-2">
      {OPTIONS.map((opt) => {
        const count = opt === '전체' ? modules.length : modules.filter((m) => m.career === opt).length
        const active = value === opt
        const color = opt === '전체' ? 'var(--gnu-grey)' : CAREER_COLOR[opt]
        return (
          <button
            key={opt}
            type="button"
            role="radio"
            aria-checked={active}
            disabled={count === 0}
            onClick={() => onChange(opt)}
            className={`rounded-full border px-3.5 py-1.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-35 ${
              active ? 'text-white' : 'border-ui-line bg-ui-surface text-ui-ink hover:bg-ui-hover'
            }`}
            style={active ? { backgroundColor: color, borderColor: color } : undefined}
          >
            {opt}
            <span className={`ml-1.5 text-xs ${active ? 'text-white/85' : 'text-ui-ink-muted'}`}>{count}</span>
          </button>
        )
      })}
    </div>
  )
}
