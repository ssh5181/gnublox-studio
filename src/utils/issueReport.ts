/**
 * 학과별 검증 결과를 엑셀로 내려받는다. 학과에 보완 요청을 보낼 때 그대로 첨부할 수 있게 만든다.
 */
import * as XLSX from 'xlsx'
import type { IssueSeverity, IssueType, ValidationIssue } from '../types/curriculum'
import type { BatchDept } from './batch'
import { describeDiff } from './deptDiff'

export const ISSUE_TYPE_LABEL: Record<IssueType, string> = {
  'missing-column': '컬럼 누락',
  'missing-value': '값 누락',
  'invalid-number': '숫자 오류',
  'invalid-value': '형식 오류',
  'module-info-mismatch': '모듈 정보 불일치',
  'credit-shortage': '학점 미달',
  'semester-bottleneck': '학기 병목',
}

export const SEVERITY_LABEL: Record<IssueSeverity, string> = { error: '오류', warning: '경고', info: '정보' }

const ISSUE_HEADER = ['대학', '학부(과)', '파일', '행', '구분', '유형', '모듈코드', '내용', '조치']
const SUMMARY_HEADER = ['대학', '학부(과)', '파일', '오류', '경고', '상태', '공개본 대비 변경']

const SEVERITY_ORDER: Record<IssueSeverity, number> = { error: 0, warning: 1, info: 2 }

/** 오류, 경고, 정보 순. 같은 구분 안에서는 행 번호 순 */
export const sortIssues = (issues: ValidationIssue[]) =>
  [...issues].sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity] || (a.rowNumber ?? 0) - (b.rowNumber ?? 0))

/** 시트 한 줄씩: 오류 먼저, 그다음 경고 */
export function issueRows(depts: BatchDept[]): (string | number)[][] {
  return depts.flatMap((d) =>
    sortIssues(d.issues)
      .map((i) => [
        d.dept.college,
        d.dept.name,
        d.fileName,
        i.rowNumber ?? '',
        SEVERITY_LABEL[i.severity],
        ISSUE_TYPE_LABEL[i.type],
        i.moduleCode ?? '',
        i.message,
        i.severity === 'error' ? '수정 필요' : '확인 요청',
      ]),
  )
}

export function summaryRows(depts: BatchDept[]): (string | number)[][] {
  return depts.map((d) => [
    d.dept.college,
    d.dept.name,
    d.fileName,
    d.errors,
    d.warnings,
    d.errors ? '보완 필요' : d.warnings ? '확인 권장' : '이상 없음',
    describeDiff(d.diff),
  ])
}

export function issuesWorkbook(depts: BatchDept[]): XLSX.WorkBook {
  const wb = XLSX.utils.book_new()
  const summary = XLSX.utils.aoa_to_sheet([SUMMARY_HEADER, ...summaryRows(depts)])
  summary['!cols'] = [12, 22, 28, 6, 6, 10, 40].map((wch) => ({ wch }))
  XLSX.utils.book_append_sheet(wb, summary, '학과별 요약')
  const detail = XLSX.utils.aoa_to_sheet([ISSUE_HEADER, ...issueRows(depts)])
  detail['!cols'] = [12, 22, 28, 5, 5, 12, 10, 70, 10].map((wch) => ({ wch }))
  XLSX.utils.book_append_sheet(wb, detail, '검증 결과')
  return wb
}

export function downloadIssuesXlsx(depts: BatchDept[], fileName: string) {
  const bytes = XLSX.write(issuesWorkbook(depts), { type: 'array', bookType: 'xlsx', compression: true }) as ArrayBuffer
  const blob = new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = fileName
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export const safeFileName = (s: string) => s.replace(/[\\/:*?"<>|\s]+/g, '_')
