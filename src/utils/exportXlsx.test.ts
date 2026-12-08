import * as XLSX from 'xlsx'
import { describe, expect, it } from 'vitest'
import { publishedCurriculum } from '../data'
import { parseWorkbook } from './excelParser'
import { toPublishedCurriculum } from './exportJson'
import { departmentsToWorkbook, FORM_SHEET_NAME } from './exportXlsx'
import { buildCurriculum } from './validator'

describe('공개본 → 표준 양식 엑셀', () => {
  it('내려받은 엑셀을 다시 올리면 같은 학과 데이터가 된다', () => {
    const depts = publishedCurriculum.colleges.flatMap((c) => c.departments)
    const wb = departmentsToWorkbook(depts)
    expect(wb.SheetNames).toEqual([FORM_SHEET_NAME])
    const header = XLSX.utils.sheet_to_json<string[]>(wb.Sheets[FORM_SHEET_NAME], { header: 1 })[1]
    expect(header.slice(-3)).toEqual(['모듈내필수', '모듈연번', '모듈개설시기'])
    const reread = XLSX.read(XLSX.write(wb, { type: 'array', bookType: 'xlsx' }), { type: 'array' })
    const built = buildCurriculum(parseWorkbook(reread))
    expect(built.issues.filter((i) => i.severity === 'error')).toEqual([])
    const again = toPublishedCurriculum(built.data, publishedCurriculum.meta)
    expect(again.colleges).toEqual(publishedCurriculum.colleges)
    expect(again.colleges[0].departments[0].modules[0].openTerm).toEqual({ year: 2027, semester: 1 })
  })
})
