/**
 * 공개 중인 학과 데이터를 표준 입력 양식(엑셀)으로 되돌린다.
 * 학과 담당자가 현재 공개본을 받아 고친 뒤 다시 올리는 "원포인트 수정"에 쓴다.
 */
import * as XLSX from 'xlsx'
import type { ColumnKey, Department } from '../types/curriculum'
import { OPTIONAL_COLUMNS, REQUIRED_COLUMNS } from './excelParser'
import { formatOpenTermCell } from './openTerm'

export const FORM_SHEET_NAME = '1. 모듈편성표_입력'
const COLUMNS: ColumnKey[] = [...REQUIRED_COLUMNS, ...OPTIONAL_COLUMNS]

/** 모듈 × 교과목 한 줄씩 (여러 모듈에 편성된 과목은 모듈마다 한 줄) */
export function departmentsToRows(departments: Department[]): Record<ColumnKey, string | number>[] {
  const rows: Record<ColumnKey, string | number>[] = []
  for (const d of departments) {
    for (const m of d.modules) {
      for (const c of m.courses) {
        rows.push({
          연번: rows.length + 1,
          대학: d.college,
          '학부(과)': d.name,
          모듈구분: m.kind,
          모듈코드: m.code,
          모듈명: m.name,
          모듈최소인증학점: m.minCredits,
          학수번호: c.isNew ? '신설' : c.code,
          교과목명: c.name,
          이수구분: c.category,
          학점: c.credits,
          개설학년: c.year,
          개설학기: c.semesters.join(','),
          '진출분야(도착점)': m.destination,
          모듈설명: m.description,
          모듈내필수: c.isCoreInModule ? 'O' : '',
          모듈연번: m.seq ?? '',
          모듈개설시기: m.openTerm ? formatOpenTermCell(m.openTerm) : '',
        })
      }
    }
  }
  return rows
}

export function departmentsToWorkbook(departments: Department[], title = 'GNUBLOX 모듈형 교육과정 편성표'): XLSX.WorkBook {
  const rows = departmentsToRows(departments)
  const matrix: (string | number)[][] = [[title], COLUMNS, ...rows.map((r) => COLUMNS.map((c) => r[c]))]
  const sheet = XLSX.utils.aoa_to_sheet(matrix)
  sheet['!merges'] = [{ s: { r: 0, c: 0 }, e: { r: 0, c: COLUMNS.length - 1 } }]
  sheet['!cols'] = COLUMNS.map((c) => ({ wch: c === '교과목명' || c === '모듈명' ? 28 : c === '모듈설명' || c === '진출분야(도착점)' ? 40 : 10 }))
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, sheet, FORM_SHEET_NAME)
  return wb
}

/** 브라우저에서 .xlsx로 내려받기 */
export function downloadDepartmentsXlsx(departments: Department[], fileName: string) {
  const bytes = XLSX.write(departmentsToWorkbook(departments), { type: 'array', bookType: 'xlsx', compression: true }) as ArrayBuffer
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
