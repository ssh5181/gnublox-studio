/**
 * GNUBLOX 교육과정 데이터 모델
 * College[] -> Department[] -> Module[] -> Course[]
 */

/** 모듈코드 접두어로 분류되는 진로 유형 */
export type CareerType = '연구' | '취업' | '창업' | '기타'

/** 모듈구분 */
export type ModuleKind = '필수' | '선택'

/**
 * 이수구분: 전필(전공필수) / 전선(전공선택).
 * 경상국립대학교 전공 교과목은 이 두 가지만 쓴다. '기타'는 값이 없을 때의 내부 대비값이다.
 */
export type CourseCategory = '전필' | '전선' | '기타'

/** 범례·안내에 표시하는 표준 이수구분 */
export const STANDARD_CATEGORIES = ['전필', '전선'] as const

/** 개설학년: 1~6 또는 전학년 */
export type OfferedYear = number | '전학년'

export interface Course {
  /** 학과 내 고유 키 (학수번호, 신설이면 교과목명 기준) */
  key: string
  /** 학수번호 (신설이면 '신설') */
  code: string
  name: string
  category: CourseCategory
  credits: number
  year: OfferedYear
  /** 개설학기 목록. 양학기면 [1, 2] */
  semesters: number[]
  isNew: boolean
  /** 모듈내필수(선택 컬럼) */
  isCoreInModule: boolean
  /** 이 과목이 함께 편성된 같은 학과 내 다른 모듈 코드 */
  sharedModuleCodes: string[]
  /** 원본 엑셀 행 번호 (1-based, 진단용) */
  rowNumber?: number
}

export interface Module {
  code: string
  name: string
  kind: ModuleKind
  career: CareerType
  minCredits: number
  /** 편성 교과목 학점 합계 */
  totalCredits: number
  destination: string
  description: string
  /** 모듈연번: 본부가 매기는 전체 모듈 일련번호 (선택) */
  seq?: number
  /** 모듈개설시기: 이 모듈을 처음 운영하는 학년도·학기 (선택) */
  openTerm?: OpenTerm
  courses: Course[]
}

/** 모듈개설시기. 양식에는 '2026.1학기'처럼 적는다 */
export interface OpenTerm {
  year: number
  semester: 1 | 2
}

export interface Department {
  id: string
  name: string
  college: string
  modules: Module[]
  /** 데이터에 존재하는 최대 학년 (로드맵 컬럼 확장용: 4, 5, 6) */
  maxYear: number
}

export interface College {
  name: string
  departments: Department[]
}

export interface CurriculumMeta {
  schemaVersion: 1
  academicYear: string
  title: string
  publisher: string
  generatedAt: string
}

export interface CurriculumData {
  meta: CurriculumMeta
  colleges: College[]
}

/* ----------------------------- 입력/진단 ----------------------------- */

/** 표준 입력 컬럼 키 */
export type ColumnKey =
  | '연번'
  | '대학'
  | '학부(과)'
  | '모듈구분'
  | '모듈코드'
  | '모듈명'
  | '모듈최소인증학점'
  | '학수번호'
  | '교과목명'
  | '이수구분'
  | '학점'
  | '개설학년'
  | '개설학기'
  | '진출분야(도착점)'
  | '모듈설명'
  | '모듈내필수'
  | '모듈연번'
  | '모듈개설시기'

export interface RawRow {
  /** 원본 시트 기준 행 번호 (1-based) */
  rowNumber: number
  values: Partial<Record<ColumnKey, string>>
}

export interface ParseResult {
  rows: RawRow[]
  sheetName: string
  /** 헤더에서 발견된 표준 컬럼 */
  columns: ColumnKey[]
  /** 누락된 필수 컬럼 */
  missingColumns: ColumnKey[]
  /** CSV일 때 감지된 인코딩 */
  encoding?: 'utf-8' | 'euc-kr'
}

export type IssueSeverity = 'error' | 'warning' | 'info'

export type IssueType =
  | 'missing-column'
  | 'missing-value'
  | 'invalid-number'
  | 'invalid-value'
  | 'module-info-mismatch'
  | 'credit-shortage'
  | 'semester-bottleneck'

export interface ValidationIssue {
  severity: IssueSeverity
  type: IssueType
  message: string
  college?: string
  department?: string
  moduleCode?: string
  rowNumber?: number
  /** 병목 경고일 때 학기 라벨 (예: '3-1') */
  semesterLabel?: string
  /** 학과 전체 병목 경고일 때 기준을 넘은 이수구분 */
  overCategories?: SplitCategory[]
}

/** 학생 부담을 따로 계산하는 이수구분: 전필은 모두 듣고, 전선은 골라 듣는다 */
export type SplitCategory = '전필' | '전선'

export interface CourseLoad {
  courseCount: number
  credits: number
}

export interface SemesterStat {
  year: number
  semester: number
  /** '3-1' 형식 */
  label: string
  courseCount: number
  credits: number
  /** 이수구분별 과목 수·학점 */
  byCategory: Record<SplitCategory, CourseLoad>
}

export interface DepartmentStats {
  departmentId: string
  college: string
  department: string
  bySemester: SemesterStat[]
}

export interface CurriculumSummary {
  colleges: number
  departments: number
  modules: number
  /** 학과 내 중복 제거 교과목 수 합계 */
  courses: number
  /** 모듈-교과목 편성 건수 (원본 행 수) */
  placements: number
}

export interface BuildResult {
  data: CurriculumData
  issues: ValidationIssue[]
  stats: DepartmentStats[]
  summary: CurriculumSummary
}
