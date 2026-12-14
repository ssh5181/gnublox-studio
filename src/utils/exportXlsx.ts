/**
 * 공개 중인 학과 데이터를 표준 입력 양식(엑셀)으로 되돌린다.
 * 학과 담당자가 현재 공개본을 받아 고친 뒤 다시 올리는 "원포인트 수정"과 학과 배포용 빈 양식에 쓴다.
 */
import * as XLSX from 'xlsx'
import type { ColumnKey, Department } from '../types/curriculum'
import { OPTIONAL_COLUMNS, REQUIRED_COLUMNS } from './excelParser'
import { formatOpenTermCell } from './openTerm'
import { COLUMN_GUIDE, EXAMPLE_DEPT, EXAMPLE_MODULES, GUIDE_PRINCIPLES } from '../content/formGuide'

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

export const GUIDE_SHEET_NAME = '0. 작성안내'
/** 이름에 '모듈편성표'를 넣지 않는다: 파서가 이 시트를 입력 시트로 고르지 않게 */
export const EXAMPLE_SHEET_NAME = '작성예시'

const COL_WIDTHS = COLUMNS.map((c) => ({ wch: c === '교과목명' || c === '모듈명' ? 28 : c === '모듈설명' || c === '진출분야(도착점)' ? 40 : 12 }))

function writerLabel(c: ColumnKey) {
  const w = COLUMN_GUIDE[c].writer
  return w === '본부' ? '본부 기재' : w === '학과(선택)' ? '학과 기재(선택)' : '학과 기재'
}

/** 열 이름 행에 작성 규칙 메모를 단다 (마우스를 올리면 보임) */
function addHeaderNotes(sheet: XLSX.WorkSheet, headerRow: number) {
  COLUMNS.forEach((c, i) => {
    const cell = sheet[XLSX.utils.encode_cell({ r: headerRow, c: i })]
    if (!cell) return
    const g = COLUMN_GUIDE[c]
    const text = [`[${writerLabel(c)}] ${g.rule}`, g.example && `예: ${g.example}`].filter(Boolean).join('\n')
    cell.c = [{ a: 'GNUBLOX', t: text }]
    cell.c.hidden = true
  })
}

function guideSheet(): XLSX.WorkSheet {
  const matrix: string[][] = [
    ['GNUBLOX 모듈형 교육과정 편성표 작성안내'],
    [],
    ['작성 원칙'],
    ...GUIDE_PRINCIPLES.map((p) => [p]),
    [],
    ['열별 작성 방법'],
    ['열 이름', '기재', '입력 규칙', '예시', '결과보고서 연결 항목'],
    ...COLUMNS.map((c) => [c, writerLabel(c), COLUMN_GUIDE[c].rule, COLUMN_GUIDE[c].example, COLUMN_GUIDE[c].report]),
  ]
  const sheet = XLSX.utils.aoa_to_sheet(matrix)
  sheet['!cols'] = [{ wch: 18 }, { wch: 14 }, { wch: 80 }, { wch: 30 }, { wch: 32 }]
  return sheet
}

function exampleSheet(): XLSX.WorkSheet {
  const rows: (string | number)[][] = []
  for (const m of EXAMPLE_MODULES) {
    for (const c of m.courses) {
      const r: Record<ColumnKey, string | number> = {
        연번: '',
        대학: EXAMPLE_DEPT.college,
        '학부(과)': EXAMPLE_DEPT.name,
        모듈구분: m.kind,
        모듈코드: m.code,
        모듈명: m.name,
        모듈최소인증학점: m.minCredits,
        학수번호: c.code,
        교과목명: c.name,
        이수구분: c.category,
        학점: c.credits,
        개설학년: c.year,
        개설학기: c.semester,
        '진출분야(도착점)': m.destination,
        모듈설명: m.description,
        모듈내필수: c.core ? 'O' : '',
        모듈연번: '',
        모듈개설시기: '',
      }
      rows.push(COLUMNS.map((k) => r[k]))
    }
  }
  const matrix = [
    ['작성예시 (참고용: 업로드할 때 이 시트는 읽지 않습니다. 영어영문학부 영어전공 공개본 일부)'],
    COLUMNS.map((c) => COLUMN_GUIDE[c].hint),
    COLUMNS,
    ...rows,
  ]
  const sheet = XLSX.utils.aoa_to_sheet(matrix)
  sheet['!merges'] = [{ s: { r: 0, c: 0 }, e: { r: 0, c: COLUMNS.length - 1 } }]
  sheet['!cols'] = COL_WIDTHS
  return sheet
}

/**
 * 표준 입력 양식 엑셀.
 * 시트: '0. 작성안내' → '1. 모듈편성표_입력' → '작성예시'.
 * 입력 시트는 1행 제목, 2행 열별 힌트, 3행 열 이름(메모 포함), 4행부터 데이터.
 * 파서는 상단 15행 안에서 열 이름 행을 찾으므로 힌트 행이 있어도 그대로 읽는다.
 */
export function departmentsToWorkbook(departments: Department[], title = 'GNUBLOX 모듈형 교육과정 편성표'): XLSX.WorkBook {
  const rows = departmentsToRows(departments)
  const hints = COLUMNS.map((c) => COLUMN_GUIDE[c].hint)
  const matrix: (string | number)[][] = [
    [`${title}  ※ 작성 전 '0. 작성안내' 시트를 먼저 읽어 주세요. 4행부터 입력합니다.`],
    hints,
    COLUMNS,
    ...rows.map((r) => COLUMNS.map((c) => r[c])),
  ]
  const sheet = XLSX.utils.aoa_to_sheet(matrix)
  sheet['!merges'] = [{ s: { r: 0, c: 0 }, e: { r: 0, c: COLUMNS.length - 1 } }]
  sheet['!cols'] = COL_WIDTHS
  addHeaderNotes(sheet, 2)
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, guideSheet(), GUIDE_SHEET_NAME)
  XLSX.utils.book_append_sheet(wb, sheet, FORM_SHEET_NAME)
  XLSX.utils.book_append_sheet(wb, exampleSheet(), EXAMPLE_SHEET_NAME)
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
