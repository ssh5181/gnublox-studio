/**
 * xlsx / csv 파싱 및 정규화.
 * 모든 처리는 브라우저 메모리 안에서만 이루어지며 외부로 전송하지 않는다.
 */
import * as XLSX from 'xlsx'
import type { ColumnKey, ParseResult, RawRow } from '../types/curriculum'

export const REQUIRED_COLUMNS: ColumnKey[] = [
  '연번',
  '대학',
  '학부(과)',
  '모듈구분',
  '모듈코드',
  '모듈명',
  '모듈최소인증학점',
  '학수번호',
  '교과목명',
  '이수구분',
  '학점',
  '개설학년',
  '개설학기',
  '진출분야(도착점)',
  '모듈설명',
]

/** 표준 편성표(2026.12) 순서: 모듈내필수, 모듈연번, 모듈개설시기. 없어도 읽는다 (예전 양식 호환) */
export const OPTIONAL_COLUMNS: ColumnKey[] = ['모듈내필수', '모듈연번', '모듈개설시기']

const ALL_COLUMNS: ColumnKey[] = [...REQUIRED_COLUMNS, ...OPTIONAL_COLUMNS]

/** 헤더 표기 흔들림 흡수: 공백 제거, 괄호/슬래시 통일 */
export function normalizeHeader(value: string): string {
  return value
    .replace(/\s+/g, '')
    .replace(/[（]/g, '(')
    .replace(/[）]/g, ')')
    .replace(/학부\/과|학부·과|학부과/g, '학부(과)')
    .replace(/^진출분야$/, '진출분야(도착점)')
    .replace(/^최소인증학점$/, '모듈최소인증학점')
    .replace(/^(모듈)?(개설시기|개설시점|운영시기|모듈개설학기)$/, '모듈개설시기')
    .replace(/^모듈(일련번호|번호|순번)$/, '모듈연번')
}

const HEADER_LOOKUP = new Map<string, ColumnKey>(
  ALL_COLUMNS.map((c) => [normalizeHeader(c), c]),
)

/** 시트 자동 탐색: '모듈편성표' 이름을 포함한 시트 우선, 없으면 첫 시트 */
export function pickSheetName(sheetNames: string[]): string {
  const preferred = sheetNames.find((n) => n.replace(/\s+/g, '').includes('모듈편성표'))
  return preferred ?? sheetNames[0]
}

/**
 * CSV 바이트를 문자열로 디코딩. UTF-8(BOM 포함)을 먼저 엄격 모드로 시도하고
 * 실패하면 EUC-KR(CP949)로 디코딩한다.
 */
export function decodeCsv(buffer: ArrayBuffer): { text: string; encoding: 'utf-8' | 'euc-kr' } {
  const bytes = new Uint8Array(buffer)
  try {
    const text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: false }).decode(bytes)
    return { text, encoding: 'utf-8' }
  } catch {
    return { text: new TextDecoder('euc-kr').decode(bytes), encoding: 'euc-kr' }
  }
}

function cellToString(v: unknown): string {
  if (v === null || v === undefined) return ''
  return String(v).trim()
}

/**
 * 2차원 배열(시트 그대로)에서 헤더 행을 찾아 RawRow[]로 변환.
 * 표준 양식은 1행이 병합된 제목, 2행이 헤더이므로 상단 15행 안에서 탐색한다.
 */
export function rowsFromMatrix(
  matrix: unknown[][],
  sheetName = 'Sheet1',
): ParseResult {
  const scanLimit = Math.min(matrix.length, 15)
  let headerIndex = -1
  for (let i = 0; i < scanLimit; i++) {
    const normalized = (matrix[i] ?? []).map((c) => normalizeHeader(cellToString(c)))
    if (normalized.includes('교과목명') && normalized.includes('모듈코드')) {
      headerIndex = i
      break
    }
  }

  if (headerIndex === -1) {
    return { rows: [], sheetName, columns: [], missingColumns: [...REQUIRED_COLUMNS] }
  }

  const header = matrix[headerIndex].map((c) => HEADER_LOOKUP.get(normalizeHeader(cellToString(c))))
  const columns = header.filter((c): c is ColumnKey => !!c)
  const missingColumns = REQUIRED_COLUMNS.filter((c) => !columns.includes(c))

  const rows: RawRow[] = []
  for (let i = headerIndex + 1; i < matrix.length; i++) {
    const line = matrix[i] ?? []
    const values: RawRow['values'] = {}
    let hasContent = false
    header.forEach((key, col) => {
      if (!key) return
      const v = cellToString(line[col])
      if (v) hasContent = true
      // 같은 컬럼명이 두 번 나오면 먼저 나온 값 유지
      if (values[key] === undefined || values[key] === '') values[key] = v
    })
    if (!hasContent) continue
    // 모듈/교과목 정보가 전혀 없는 행(메모, 합계 등)은 건너뜀
    if (!values['교과목명'] && !values['모듈코드'] && !values['학수번호']) continue
    rows.push({ rowNumber: i + 1, values })
  }

  return { rows, sheetName, columns, missingColumns }
}

/** SheetJS workbook → ParseResult */
export function parseWorkbook(workbook: XLSX.WorkBook): ParseResult {
  const sheetName = pickSheetName(workbook.SheetNames)
  const sheet = workbook.Sheets[sheetName]
  const matrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
    header: 1,
    raw: false,
    defval: '',
    blankrows: true,
  })
  return rowsFromMatrix(matrix, sheetName)
}

/** CSV 문자열 파싱 */
export function parseCsvText(text: string): ParseResult {
  const wb = XLSX.read(text.replace(/^﻿/, ''), { type: 'string', raw: true })
  return parseWorkbook(wb)
}

/** 바이트 + 파일명으로 파싱 (xlsx/xls/csv) */
export function parseBuffer(buffer: ArrayBuffer, fileName: string): ParseResult {
  if (/\.csv$/i.test(fileName)) {
    const { text, encoding } = decodeCsv(buffer)
    return { ...parseCsvText(text), encoding }
  }
  const wb = XLSX.read(buffer, { type: 'array' })
  return parseWorkbook(wb)
}

/** 브라우저 File 객체 파싱 */
export async function parseFile(file: File): Promise<ParseResult> {
  if (!/\.(xlsx|xls|csv)$/i.test(file.name)) {
    throw new Error('지원하지 않는 파일 형식입니다. .xlsx 또는 .csv 파일을 올려 주세요.')
  }
  const buffer = await file.arrayBuffer()
  return parseBuffer(buffer, file.name)
}
