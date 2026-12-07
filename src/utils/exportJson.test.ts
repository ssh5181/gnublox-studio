import { describe, expect, it } from 'vitest'
import { publishedCurriculum } from '../data'
import { toPublishedCurriculum } from './exportJson'
import { buildCurriculum } from './validator'
import { parseCsvText } from './excelParser'
import { readFileSync } from 'node:fs'

describe('toPublishedCurriculum', () => {
  const csv = readFileSync(new URL('../data/sample-english.csv', import.meta.url), 'utf8')
  const { data } = buildCurriculum(parseCsvText(csv))

  it('메타를 반영하고 rowNumber를 제거한다', () => {
    const settings = { academicYear: '2028학년도', title: 'T', publisher: 'P', scope: 'all', showDiagnostics: true }
    const out = toPublishedCurriculum(data, settings, new Date('2027-01-01T00:00:00Z'))
    expect(out.meta).toEqual({ academicYear: '2028학년도', title: 'T', publisher: 'P', generatedAt: '2027-01-01T00:00:00.000Z', schemaVersion: 1 })
    const course = out.colleges[0].departments[0].modules[0].courses[0]
    expect('rowNumber' in course).toBe(false)
    // 원본은 바뀌지 않는다
    expect(data.colleges[0].departments[0].modules[0].courses[0].rowNumber).toBeTypeOf('number')
  })

  it('저장소의 배포 JSON과 같은 구조를 만든다', () => {
    const out = toPublishedCurriculum(data, publishedCurriculum.meta, new Date(publishedCurriculum.meta.generatedAt))
    const strip = (d: typeof out) => JSON.parse(JSON.stringify(d, (k, v) => (k === 'rowNumber' ? undefined : v)))
    expect(strip(out)).toEqual(strip(publishedCurriculum))
  })
})
