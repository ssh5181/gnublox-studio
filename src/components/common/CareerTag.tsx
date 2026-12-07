import type { CareerType } from '../../types/curriculum'
import { CAREER_COLOR } from './careerColors'

export function CareerTag({ career, className = '' }: { career: CareerType; className?: string }) {
  return (
    <span
      className={`inline-flex items-center rounded px-1.5 py-0.5 text-[11px] font-bold leading-none text-white ${className}`}
      style={{ backgroundColor: CAREER_COLOR[career] }}
    >
      {career}
    </span>
  )
}
