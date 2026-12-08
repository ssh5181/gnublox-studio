import type { CourseCategory } from '../../types/curriculum'

export const CATEGORY_COLOR: Record<CourseCategory, string> = {
  전필: 'var(--category-required)',
  전선: 'var(--category-elective)',
  기타: 'var(--gnu-silver)',
}

export const CATEGORY_LABEL: Record<CourseCategory, string> = {
  전필: '전공필수',
  전선: '전공선택',
  기타: '기타',
}
