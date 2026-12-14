/**
 * 본부 일괄 업로드: 여러 신청서식 파일을 학과 단위로 묶어 검증하고, 공개본과 비교한다.
 * 파일마다 기존 검증 엔진(buildCurriculum)을 그대로 돌리고, 결과를 학과별로 나눈다.
 * 모든 처리는 브라우저 안에서만 이루어진다.
 */
import type { ColumnKey, CurriculumData, Department, DepartmentStats, ParseResult, RawRow, ValidationIssue } from '../types/curriculum'
import { diffDepartment, type DeptDiff } from './deptDiff'
import { sortBy } from './collegeOrder'
import { departmentsToRows } from './exportXlsx'
import { buildCurriculum, type ValidatorOptions } from './validator'

/** 올린 파일 한 개 (또는 공개본에서 불러온 학과 한 개) */
export interface BatchFile {
  id: string
  name: string
  /** upload: 학과가 보낸 신청서식, published: 공개본을 불러와 바로 고치는 경우 */
  origin: 'upload' | 'published'
  parsed: ParseResult
  addedAt: string
}

export interface BatchDept {
  /** 파일ID + 학과ID */
  key: string
  fileId: string
  fileName: string
  origin: BatchFile['origin']
  dept: Department
  issues: ValidationIssue[]
  errors: number
  warnings: number
  diff: DeptDiff
  /** 같은 학과가 들어 있는 다른 파일 이름 */
  duplicates: string[]
  stats?: DepartmentStats
}

export interface BatchFileResult {
  file: BatchFile
  /** 학과로 나눌 수 없는 문제 (컬럼 누락, 학과 없음) */
  issues: ValidationIssue[]
  deptKeys: string[]
}

export interface BatchResult {
  files: BatchFileResult[]
  depts: BatchDept[]
}

export const newFileId = () => `f${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`

/** 검증 엔진과 같은 규칙으로 행이 속한 학과를 정한다 (빈 값은 '(… 미입력)') */
const rowCollege = (row: RawRow) => (row.values['대학'] ?? '').trim() || '(대학 미입력)'
const rowDeptName = (row: RawRow) => (row.values['학부(과)'] ?? '').trim() || '(학부(과) 미입력)'
const sameDept = (row: RawRow, dept: Department) => rowCollege(row) === dept.college && rowDeptName(row) === dept.name

const count = (issues: ValidationIssue[], s: ValidationIssue['severity']) => issues.filter((i) => i.severity === s).length

export function buildBatch(files: BatchFile[], published: CurriculumData, options: Partial<ValidatorOptions> = {}): BatchResult {
  const before = new Map(published.colleges.flatMap((c) => c.departments.map((d) => [d.id, d] as const)))
  const fileResults: BatchFileResult[] = []
  const depts: BatchDept[] = []

  for (const file of files) {
    const result = buildCurriculum(file.parsed, options)
    const own = result.data.colleges.flatMap((c) => c.departments)
    const rowByNumber = new Map(file.parsed.rows.map((r) => [r.rowNumber, r]))
    const belongs = (i: ValidationIssue, d: Department) => {
      const row = i.rowNumber ? rowByNumber.get(i.rowNumber) : undefined
      return row ? sameDept(row, d) : i.college === d.college && i.department === d.name
    }
    const fileIssues = result.issues.filter((i) => !own.some((d) => belongs(i, d)))
    if (own.length === 0 && file.parsed.rows.length === 0 && fileIssues.length === 0) {
      fileIssues.push({ severity: 'error', type: 'missing-value', message: '읽을 수 있는 행이 없습니다. 표준 양식의 "1. 모듈편성표_입력" 시트인지 확인해 주세요.' })
    }
    // 컬럼 누락은 파일 전체 문제지만, 학과 결과에도 오류로 보여 공개되지 않게 한다
    const fileErrors = fileIssues.filter((i) => i.type === 'missing-column')
    const keys: string[] = []
    for (const dept of own) {
      const issues = [...fileErrors, ...result.issues.filter((i) => belongs(i, dept))]
      const key = `${file.id}:${dept.id}`
      keys.push(key)
      depts.push({
        key,
        fileId: file.id,
        fileName: file.name,
        origin: file.origin,
        dept,
        issues,
        errors: count(issues, 'error'),
        warnings: count(issues, 'warning'),
        diff: diffDepartment(before.get(dept.id), dept),
        duplicates: [],
        stats: result.stats.find((s) => s.departmentId === dept.id),
      })
    }
    fileResults.push({ file, issues: fileIssues, deptKeys: keys })
  }

  // 같은 학과가 여러 파일에 있으면 어느 것을 공개할지 정할 때까지 막는다
  const byId = new Map<string, BatchDept[]>()
  for (const d of depts) byId.set(d.dept.id, [...(byId.get(d.dept.id) ?? []), d])
  for (const group of byId.values()) {
    if (group.length < 2) continue
    for (const d of group) {
      d.duplicates = group.filter((x) => x !== d).map((x) => x.fileName)
      d.issues = [
        {
          severity: 'error',
          type: 'invalid-value',
          message: `같은 학과가 다른 파일(${d.duplicates.join(', ')})에도 있습니다. 쓰지 않을 파일을 목록에서 빼 주세요.`,
          college: d.dept.college,
          department: d.dept.name,
        },
        ...d.issues,
      ]
      d.errors += 1
    }
  }
  // 학과 목록은 파일 순서가 아니라 단과대학·학과 공식 순서로 보여 준다
  return { files: fileResults, depts: sortBy(depts, (d) => d.dept) }
}

/** 공개 가능: 오류가 없고, 공개본과 달라진 내용이 있는 학과 */
export const isPublishable = (d: BatchDept) => d.errors === 0
export const hasChanges = (d: BatchDept) => d.diff.isNew || d.diff.added.length + d.diff.removed.length + d.diff.changed.length > 0 || d.diff.courseDelta !== 0

/* ------------------------------ 행 편집 ------------------------------ */

/** 파일 안에서 이 학과에 해당하는 행 */
export function rowsOfDept(parsed: ParseResult, dept: Department): RawRow[] {
  return parsed.rows.filter((r) => sameDept(r, dept))
}

export function updateCell(parsed: ParseResult, rowNumber: number, column: ColumnKey, value: string): ParseResult {
  return {
    ...parsed,
    rows: parsed.rows.map((r) => (r.rowNumber === rowNumber ? { ...r, values: { ...r.values, [column]: value } } : r)),
  }
}

export function deleteRow(parsed: ParseResult, rowNumber: number): ParseResult {
  return { ...parsed, rows: parsed.rows.filter((r) => r.rowNumber !== rowNumber) }
}

/** 행 복제: 바로 아래에 같은 값으로 새 행을 넣는다 (새 행 번호는 파일 끝 다음 번호) */
export function duplicateRow(parsed: ParseResult, rowNumber: number): ParseResult {
  const i = parsed.rows.findIndex((r) => r.rowNumber === rowNumber)
  if (i < 0) return parsed
  const next = Math.max(0, ...parsed.rows.map((r) => r.rowNumber)) + 1
  const copy: RawRow = { rowNumber: next, values: { ...parsed.rows[i].values, 교과목명: '', 학수번호: '' } }
  return { ...parsed, rows: [...parsed.rows.slice(0, i + 1), copy, ...parsed.rows.slice(i + 1)] }
}

/** 공개 중인 학과를 편집용 행으로 바꾼다 (공개본을 불러와 바로 고칠 때) */
export function departmentToParsed(dept: Department): ParseResult {
  const rows = departmentsToRows([dept]).map((r, i) => ({
    // 내려받는 표준 양식처럼 1행 제목, 2행 힌트, 3행 헤더, 4행부터 데이터
    rowNumber: i + 4,
    values: Object.fromEntries(Object.entries(r).map(([k, v]) => [k, String(v)])) as RawRow['values'],
  }))
  return { rows, sheetName: '공개본', columns: Object.keys(rows[0]?.values ?? {}) as ColumnKey[], missingColumns: [] }
}
