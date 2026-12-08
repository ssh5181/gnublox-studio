import { describe, expect, it } from 'vitest'
import * as XLSX from 'xlsx'
import { decodeCsv, parseBuffer, pickSheetName, rowsFromMatrix } from './excelParser'

const HEADER = ['연번', '대학', '학부(과)', '모듈구분', '모듈코드', '모듈명', '모듈최소인증학점', '학수번호', '교과목명', '이수구분', '학점', '개설학년', '개설학기', '진출분야(도착점)', '모듈설명']
const ROW = ['1', '인문대학', '영어영문학부 영어전공', '선택', '취업A', '통번역', '9', '11026828', '영어통번역의이론과실제', '전선', '3', '2', '1', '공공 분야', '설명']

const toArrayBuffer = (u8: Uint8Array) => u8.buffer.slice(u8.byteOffset, u8.byteOffset + u8.byteLength) as ArrayBuffer

describe('excelParser', () => {
  it('표준 양식처럼 1행이 제목이고 2행이 헤더여도 헤더를 찾는다', () => {
    const r = rowsFromMatrix([['GNUBLOX 모듈형 전공교육과정 편성표 (안내문)'], HEADER, ROW, [], ['', '', '']])
    expect(r.missingColumns).toEqual([])
    expect(r.rows).toHaveLength(1)
    expect(r.rows[0].rowNumber).toBe(3)
    expect(r.rows[0].values['교과목명']).toBe('영어통번역의이론과실제')
  })

  it('헤더 공백·표기 흔들림을 흡수하고 누락 컬럼을 보고한다', () => {
    const header = HEADER.map((h) => (h === '학부(과)' ? '학부 / 과' : h === '교과목명' ? ' 교과목 명 ' : h)).filter((h) => h !== '모듈설명')
    const r = rowsFromMatrix([header, ROW.slice(0, 14)])
    expect(r.columns).toContain('학부(과)')
    expect(r.columns).toContain('교과목명')
    expect(r.missingColumns).toEqual(['모듈설명'])
  })

  it('표준 편성표의 모듈연번·모듈개설시기 컬럼을 읽고, 범례 행은 건너뛴다', () => {
    const r = rowsFromMatrix([['GNUBLOX 모듈형 교육과정 편성표'], [...HEADER, '모듈내필수', '모듈연번', ' 모듈 개설시기 '], [...ROW, '', '25', '2027.1학기'], ['[범례] 노란색 모듈코드 = 임의 부여']])
    expect(r.missingColumns).toEqual([])
    expect(r.columns.slice(-2)).toEqual(['모듈연번', '모듈개설시기'])
    expect(r.rows).toHaveLength(1)
    expect(r.rows[0].values['모듈개설시기']).toBe('2027.1학기')
  })

  it('헤더를 못 찾으면 모든 필수 컬럼을 누락으로 보고한다', () => {
    const r = rowsFromMatrix([['a', 'b'], ['1', '2']])
    expect(r.rows).toEqual([])
    expect(r.missingColumns).toHaveLength(15)
  })

  it('모듈편성표 시트를 우선 선택한다', () => {
    expect(pickSheetName(['안내', '1. 모듈편성표_입력', '2. 이수로드맵_자동생성'])).toBe('1. 모듈편성표_입력')
    expect(pickSheetName(['Sheet1', 'Sheet2'])).toBe('Sheet1')
  })

  it('xlsx 파일을 읽는다 (선택 컬럼 모듈내필수 포함)', () => {
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['안내']]), '안내')
    XLSX.utils.book_append_sheet(
      wb,
      XLSX.utils.aoa_to_sheet([['제목'], [...HEADER, '모듈내필수'], [...ROW, 'O']]),
      '1. 모듈편성표_입력',
    )
    const buf = XLSX.write(wb, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer
    const r = parseBuffer(buf, 'test.xlsx')
    expect(r.sheetName).toBe('1. 모듈편성표_입력')
    expect(r.rows[0].values['모듈내필수']).toBe('O')
  })

  it('UTF-8 BOM CSV를 읽고 따옴표 안의 "1,2"를 숫자로 바꾸지 않는다', () => {
    const csv = '﻿' + HEADER.join(',') + '\n' + ROW.map((v, i) => (i === 12 ? '"1,2"' : v)).join(',') + '\n'
    const r = parseBuffer(toArrayBuffer(new TextEncoder().encode(csv)), 'a.csv')
    expect(r.encoding).toBe('utf-8')
    expect(r.missingColumns).toEqual([])
    expect(r.rows[0].values['개설학기']).toBe('1,2')
    expect(r.rows[0].values['학수번호']).toBe('11026828')
  })

  it('EUC-KR CSV를 자동 감지한다', () => {
    const b64 =
      'v6y5+Cy068fQLMfQus4osPopLLjwteKxuLrQLLjwteLE2rXlLLjwteK47Sy48LXiw9a80sDOwfXH0MGhLMfQvPa5+MijLLGzsPq48bjtLMDMvPaxuLrQLMfQwaEssLO8s8fQs+IssLO8s8fQseIswfjD4rrQvt8otbXC+MGhKSy48LXivLO47QoxLLD4sPq068fQLLHisOiw+MfQus4sx8q89iy/rLG4QSy8s7Dov6yxuCw5LL3FvLMsseKw6LyzsOgswPzHyiwzLDIsIjEsMiIsv6yxuLzSLLyzuO0K'
    const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))
    expect(decodeCsv(toArrayBuffer(bytes)).encoding).toBe('euc-kr')
    const r = parseBuffer(toArrayBuffer(bytes), 'euc.csv')
    expect(r.encoding).toBe('euc-kr')
    expect(r.rows[0].values['대학']).toBe('공과대학')
    expect(r.rows[0].values['개설학기']).toBe('1,2')
  })
})
