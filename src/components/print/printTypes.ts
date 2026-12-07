import type { CurriculumMeta, Department } from '../../types/curriculum'

export type PrintMeta = Pick<CurriculumMeta, 'academicYear' | 'title' | 'publisher'>

export interface PrintDocumentProps {
  meta: PrintMeta
  departments: Department[]
}
