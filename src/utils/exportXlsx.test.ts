import * as XLSX from 'xlsx'
import { describe, expect, it } from 'vitest'
import { publishedCurriculum } from '../data'
import { parseWorkbook } from './excelParser'
import { toPublishedCurriculum } from './exportJson'
import { COLUMN_GUIDE, EXAMPLE_MODULES } from '../content/formGuide'
import { OPTIONAL_COLUMNS, REQUIRED_COLUMNS } from './excelParser'
import { departmentsToWorkbook, EXAMPLE_SHEET_NAME, FORM_SHEET_NAME, GUIDE_SHEET_NAME } from './exportXlsx'
import { buildCurriculum } from './validator'

describe('공개본 → 표준 양식 엑셀', () => {
  it('내려받은 엑셀을 다시 올리면 같은 학과 데이터가 된다', () => {
    const depts = publishedCurriculum.colleges.flatMap((c) => c.departments)
    const wb = departmentsToWorkbook(depts)
    expect(wb.SheetNames).toEqual([GUIDE_SHEET_NAME, FORM_SHEET_NAME, EXAMPLE_SHEET_NAME])
    const header = XLSX.utils.sheet_to_json<string[]>(wb.Sheets[FORM_SHEET_NAME], { header: 1 })[2]
    expect(header.slice(-3)).toEqual(['모듈내필수', '모듈연번', '모듈개설시기'])
    const reread = XLSX.read(XLSX.write(wb, { type: 'array', bookType: 'xlsx' }), { type: 'array' })
    const built = buildCurriculum(parseWorkbook(reread))
    expect(built.issues.filter((i) => i.severity === 'error')).toEqual([])
    const again = toPublishedCurriculum(built.data, publishedCurriculum.meta)
    expect(again.colleges).toEqual(publishedCurriculum.colleges)
    expect(again.colleges[0].departments[0].modules[0].openTerm).toEqual({ year: 2027, semester: 1 })
  })
  it('빈 양식: 작성안내·예시 시트가 있어도 업로드하면 데이터가 0행이다', () => {
    const wb = departmentsToWorkbook([])
    const reread = XLSX.read(XLSX.write(wb, { type: 'array', bookType: 'xlsx' }), { type: 'array' })
    const parsed = parseWorkbook(reread)
    expect(parsed.sheetName).toBe(FORM_SHEET_NAME)
    expect(parsed.missingColumns).toEqual([])
    expect(parsed.rows).toEqual([])
    // 헤더 메모가 남아 있다
    const a3 = reread.Sheets[FORM_SHEET_NAME]['A3']
    expect(a3.c?.[0]?.t).toContain('본부 기재')
  })

  it('작성예시 시트만 떼어 올려도 오류 없이 읽힌다 (예시가 규칙과 맞는지)', () => {
    const wb = departmentsToWorkbook([])
    const example = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(example, wb.Sheets[EXAMPLE_SHEET_NAME], 'Sheet1')
    const built = buildCurriculum(parseWorkbook(example))
    expect(built.issues.filter((i) => i.severity === 'error')).toEqual([])
    const rows = EXAMPLE_MODULES.reduce((n, m) => n + m.courses.length, 0)
    expect(built.data.colleges[0].departments[0].modules.flatMap((m) => m.courses)).toHaveLength(rows)
  })

  it('작성안내는 양식의 모든 열을 다룬다', () => {
    expect(Object.keys(COLUMN_GUIDE).sort()).toEqual([...REQUIRED_COLUMNS, ...OPTIONAL_COLUMNS].sort())
  })
})
