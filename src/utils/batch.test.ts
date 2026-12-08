import { describe, expect, it } from 'vitest'
import { publishedCurriculum } from '../data'
import type { ParseResult } from '../types/curriculum'
import { buildBatch, deleteRow, departmentToParsed, duplicateRow, hasChanges, rowsOfDept, updateCell, type BatchFile } from './batch'
import { issueRows, summaryRows } from './issueReport'

const dept = publishedCurriculum.colleges[0].departments[0]
const file = (name: string, parsed: ParseResult, origin: BatchFile['origin'] = 'upload'): BatchFile => ({
  id: name,
  name,
  origin,
  parsed,
  addedAt: '2026-12-08T00:00:00Z',
})
const base = departmentToParsed(dept)

describe('일괄 업로드 검증', () => {
  it('공개본을 불러오면 오류 없이 같은 학과로 다시 만들어지고, 바뀐 내용이 없다', () => {
    const r = buildBatch([file('a.xlsx', base, 'published')], publishedCurriculum)
    expect(r.depts).toHaveLength(1)
    expect(r.depts[0].dept.id).toBe(dept.id)
    expect(r.depts[0].errors).toBe(0)
    expect(hasChanges(r.depts[0])).toBe(false)
  })

  it('여러 파일을 학과별로 나누고, 오류는 그 학과에만 붙는다', () => {
    const other = {
      ...base,
      rows: base.rows.map((r) => ({ ...r, values: { ...r.values, '학부(과)': '새학과', 대학: '공과대학' } })),
    }
    const broken = updateCell(other, other.rows[0].rowNumber, '학점', '셋')
    const r = buildBatch([file('a.xlsx', base), file('b.xlsx', broken)], publishedCurriculum)
    expect(r.depts.map((d) => [d.dept.name, d.errors > 0, d.diff.isNew])).toEqual([
      [dept.name, false, false],
      ['새학과', true, true],
    ])
    expect(r.depts[1].issues.some((i) => i.type === 'invalid-number' && i.rowNumber === other.rows[0].rowNumber)).toBe(true)
  })

  it('같은 학과가 두 파일에 있으면 둘 다 오류로 막는다', () => {
    const r = buildBatch([file('a.xlsx', base), file('b.xlsx', base)], publishedCurriculum)
    expect(r.depts.every((d) => d.errors > 0 && d.duplicates.length === 1)).toBe(true)
    expect(r.depts[0].duplicates).toEqual(['b.xlsx'])
  })

  it('필수 컬럼이 빠진 파일은 파일 문제로 보이고 학과도 공개되지 않는다', () => {
    const r = buildBatch([file('a.xlsx', { ...base, missingColumns: ['모듈설명'] })], publishedCurriculum)
    expect(r.files[0].issues.map((i) => i.type)).toEqual(['missing-column'])
    expect(r.depts[0].errors).toBeGreaterThan(0)
  })

  it('행이 없는 파일은 파일 오류로 알린다', () => {
    const r = buildBatch([file('empty.xlsx', { rows: [], sheetName: 'x', columns: [], missingColumns: [] })], publishedCurriculum)
    expect(r.depts).toHaveLength(0)
    expect(r.files[0].issues[0].severity).toBe('error')
  })
})

describe('개별 항목 바로 수정', () => {
  it('셀을 고치면 다시 검증되어 오류가 사라진다', () => {
    const n = base.rows[0].rowNumber
    const broken = updateCell(base, n, '개설학기', '3')
    expect(buildBatch([file('a', broken)], publishedCurriculum).depts[0].errors).toBe(1)
    const fixed = updateCell(broken, n, '개설학기', '1')
    expect(buildBatch([file('a', fixed)], publishedCurriculum).depts[0].errors).toBe(0)
  })

  it('행 복제·삭제', () => {
    const n = base.rows[0].rowNumber
    const dup = duplicateRow(base, n)
    expect(dup.rows).toHaveLength(base.rows.length + 1)
    expect(dup.rows[1].values.교과목명).toBe('')
    expect(dup.rows[1].values.모듈코드).toBe(base.rows[0].values.모듈코드)
    expect(deleteRow(base, n).rows).toHaveLength(base.rows.length - 1)
    const result = buildBatch([file('a', deleteRow(base, n))], publishedCurriculum)
    expect(hasChanges(result.depts[0])).toBe(true)
  })

  it('학과 행만 골라낸다 (빈 대학 값도 같은 규칙)', () => {
    const blank = updateCell(base, base.rows[0].rowNumber, '대학', '')
    const r = buildBatch([file('a', blank)], publishedCurriculum)
    const odd = r.depts.find((d) => d.dept.college === '(대학 미입력)')!
    expect(rowsOfDept(blank, odd.dept)).toHaveLength(1)
    expect(odd.issues.some((i) => i.type === 'missing-value')).toBe(true)
  })
})

describe('검증 결과 엑셀', () => {
  it('학과·파일·행과 조치가 함께 나온다', () => {
    const broken = updateCell(base, base.rows[0].rowNumber, '학점', '셋')
    const r = buildBatch([file('영문.xlsx', broken)], publishedCurriculum)
    const rows = issueRows(r.depts)
    expect(rows[0].slice(0, 6)).toEqual([dept.college, dept.name, '영문.xlsx', base.rows[0].rowNumber, '오류', '숫자 오류'])
    expect(rows[0][8]).toBe('수정 필요')
    expect(summaryRows(r.depts)[0][5]).toBe('보완 필요')
  })
})
