export type PrintScope = 'all' | 'selected'

export interface StudioSettings {
  academicYear: string
  title: string
  publisher: string
  scope: PrintScope
  /** scope가 selected일 때 출력할 학과 id */
  selectedDeptIds: string[]
  /** 화면에서만 병목·오류 강조 (인쇄 시 자동 숨김) */
  showDiagnostics: boolean
  bottleneckCourseCount: number
  bottleneckCredits: number
}

export const DEFAULT_SETTINGS: StudioSettings = {
  academicYear: '2027학년도',
  title: 'GNUBLOX 교육과정 가이드북',
  publisher: '경상국립대학교 교육혁신처',
  scope: 'all',
  selectedDeptIds: [],
  showDiagnostics: true,
  bottleneckCourseCount: 4,
  bottleneckCredits: 12,
}
