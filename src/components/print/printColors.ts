import type { CareerType, CourseCategory } from '../../types/curriculum'

/** 인쇄물은 테마와 무관하게 고정 색을 쓴다 */
export const CAREER_HEX: Record<CareerType, string> = { 연구: '#009EDB', 취업: '#0D9488', 창업: '#B3A177', 기타: '#43525A' }

export const CATEGORY_HEX: Record<CourseCategory, string> = {
  전필: '#009EDB',
  전선: '#BCBEC0',
  기타: '#BCBEC0',
}

/** 진로 색 면 위 아이콘 원 색 (면 색에 흰색 20%를 섞은 단색. 인쇄·PDF 호환을 위해 투명도 대신 사용) */
export const CAREER_RING_ON_FILL: Record<'연구' | '취업' | '창업', string> = {
  연구: '#33B1E2',
  취업: '#3DA9A0',
  창업: '#C2B492',
}
