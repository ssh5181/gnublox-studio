import type { CareerType } from '../../types/curriculum'

export const CAREER_COLOR: Record<CareerType, string> = {
  연구: 'var(--career-research)',
  취업: 'var(--career-employment)',
  창업: 'var(--career-startup)',
  기타: 'var(--career-etc)',
}
