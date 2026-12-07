import type { CareerType, CourseCategory } from '../../types/curriculum'

/** 인쇄물은 테마와 무관하게 고정 색을 쓴다 */
export const CAREER_HEX: Record<CareerType, string> = { 연구: '#009EDB', 취업: '#0D9488', 창업: '#B3A177', 기타: '#43525A' }

export const CATEGORY_HEX: Record<CourseCategory, string> = {
  전기: '#7DD3FC',
  전필: '#009EDB',
  전선: '#BCBEC0',
  일선: '#E2E8F0',
  기타: '#BCBEC0',
}
