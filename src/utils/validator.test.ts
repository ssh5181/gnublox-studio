import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import type { ColumnKey, RawRow } from '../types/curriculum'
import { parseBuffer } from './excelParser'
import { buildCurriculum, classifyCareer, parseOpenTerm, parseSemesters, parseYear } from './validator'

const base: Partial<Record<ColumnKey, string>> = {
  연번: '1',
  대학: '공과대학',
  '학부(과)': '기계공학부',
  모듈구분: '필수',
  모듈코드: '연구A',
  모듈명: '설계 연구',
  모듈최소인증학점: '9',
  학수번호: '100',
  교과목명: '기계설계',
  이수구분: '전필',
  학점: '3',
  개설학년: '2',
  개설학기: '1',
  '진출분야(도착점)': '연구소',
  모듈설명: '설명',
}
let n = 2
const row = (over: Partial<Record<ColumnKey, string>> = {}): RawRow => ({ rowNumber: ++n, values: { ...base, ...over } })

describe('값 정규화', () => {
  it('모듈코드 접두어로 진로를 분류한다', () => {
    expect(classifyCareer('연구A')).toBe('연구')
    expect(classifyCareer('취업B')).toBe('취업')
    expect(classifyCareer('창업A')).toBe('창업')
    expect(classifyCareer('융합A')).toBe('기타')
  })
  it('학년·학기를 해석한다', () => {
    expect(parseYear('3')).toBe(3)
    expect(parseYear('5학년')).toBe(5)
    expect(parseYear('전학년')).toBe('전학년')
    expect(parseYear('7')).toBeNull()
    expect(parseSemesters('1,2')).toEqual([1, 2])
    expect(parseSemesters('2학기')).toEqual([2])
    expect(parseSemesters('양학기')).toEqual([1, 2])
    expect(parseSemesters('3')).toBeNull()
  })
})

describe('buildCurriculum', () => {
  it('내장 샘플(영어영문학부 영어전공)을 원본 양식의 로드맵과 같게 계층화한다', () => {
    const buf = readFileSync(new URL('../data/sample-english.csv', import.meta.url))
    const parsed = parseBuffer(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer, 's.csv')
    const { data, issues, summary } = buildCurriculum(parsed)
    expect(summary).toEqual({ colleges: 1, departments: 1, modules: 4, courses: 13, placements: 15 })
    expect(issues).toEqual([])
    const mods = data.colleges[0].departments[0].modules
    expect(mods.map((m) => `${m.code} ${m.minCredits}/${m.totalCredits}`)).toEqual(['취업A 9/9', '취업B 9/9', '취업C 9/15', '취업D 9/12'])
    const a = mods[0].courses
    expect(a.find((c) => c.code === '11027491')!.sharedModuleCodes).toEqual(['취업C'])
    // 신설 과목은 교과목명 기준으로 중복 매핑
    const newCourse = a.find((c) => c.name === 'AI활용직업별영어통번역연습')!
    expect(newCourse.isNew).toBe(true)
    expect(newCourse.sharedModuleCodes).toEqual(['취업C'])
    expect(mods[1].courses.every((c) => c.sharedModuleCodes.length === 0)).toBe(true)
  })

  it('이름이 다른 신설 과목은 중복으로 보지 않는다', () => {
    const { data } = buildCurriculum([
      row({ 학수번호: '신설', 교과목명: 'A' }),
      row({ 모듈코드: '연구B', 학수번호: '신설', 교과목명: 'B' }),
    ])
    const mods = data.colleges[0].departments[0].modules
    expect(mods[0].courses[0].sharedModuleCodes).toEqual([])
  })

  it('학점 미달을 경고한다', () => {
    const { issues } = buildCurriculum([row(), row({ 학수번호: '101', 교과목명: '열역학' })])
    expect(issues.map((i) => i.type)).toEqual(['credit-shortage'])
    expect(issues[0].message).toContain('6학점')
  })

  describe('학기 병목', () => {
    const inSemester = (categories: string[]) =>
      categories.map((c, i) => row({ 학수번호: String(200 + i), 교과목명: `과목${i}`, 이수구분: c, 개설학년: '3', 개설학기: '1' }))
    const bottlenecks = (rows: RawRow[]) => buildCurriculum(rows).issues.filter((i) => i.type === 'semester-bottleneck')

    it('전필이 기준 이상이면 뜻이 드러나는 문구로 한 번만 경고한다', () => {
      const rows = inSemester(['전필', '전필', '전필', '전필'])
      const slot = buildCurriculum(rows).stats[0].bySemester.find((s) => s.label === '3-1')!
      expect(slot).toMatchObject({ courseCount: 4, credits: 12, byCategory: { 전필: { courseCount: 4, credits: 12 }, 전선: { courseCount: 0, credits: 0 } } })
      const found = bottlenecks(rows)
      expect(found).toHaveLength(1) // 모듈 과목이 모두 전필이면 모듈 경고는 생략
      expect(found[0]).toMatchObject({ severity: 'warning', semesterLabel: '3-1', overCategories: ['전필'] })
      expect(found[0].message).toMatch(/^개설 가능, 학생 부담 확인: /)
      expect(found[0].message).toContain('전필 4과목 12학점')
    })

    it('전필은 과목 수가 많아도 12학점 미만이면 경고하지 않고, 전선은 과목 수로도 경고한다', () => {
      const light = (c: string) => inSemester(Array(5).fill(c)).map((r) => ({ ...r, values: { ...r.values, 학점: '2' } }))
      expect(bottlenecks(light('전필'))).toEqual([])
      expect(bottlenecks(light('전선')).filter((i) => !i.moduleCode)[0].overCategories).toEqual(['전선'])
    })

    it('전필과 전선을 합쳐야만 기준을 넘으면 학과 경고를 내지 않는다', () => {
      const found = bottlenecks(inSemester(['전필', '전필', '전선', '전선']))
      expect(found).toHaveLength(1)
      expect(found[0].moduleCode).toBe('연구A') // 모듈을 이수하려면 넷 다 들어야 하므로 모듈 경고는 남는다
      expect(found[0].message).toContain('전필 2, 전선 2')
    })

    it('둘 다 넘으면 한 학기 경고 하나에 함께 적는다', () => {
      const found = bottlenecks(inSemester([...Array(4).fill('전필'), ...Array(5).fill('전선')])).filter((i) => !i.moduleCode)
      expect(found).toHaveLength(1)
      expect(found[0].overCategories).toEqual(['전필', '전선'])
      expect(found[0].message).toContain('전선 5과목 15학점')
    })
  })

  it('누락값·숫자 오류·모듈 정보 불일치를 감지한다', () => {
    const { issues } = buildCurriculum([
      row({ 교과목명: '', 학수번호: '300' }),
      row({ 학수번호: '301', 교과목명: '동역학', 학점: '삼', 모듈설명: '다른 설명' }),
      row({ 학수번호: '302', 교과목명: '재료', 학점: '6' }),
    ])
    const types = issues.map((i) => i.type)
    expect(types).toContain('missing-value')
    expect(types).toContain('invalid-number')
    expect(types).toContain('module-info-mismatch')
    expect(issues.find((i) => i.type === 'missing-value')!.message).toContain('교과목명')
  })

  it('5~6학년 과목이 있으면 maxYear를 확장한다', () => {
    const { data, stats } = buildCurriculum([row({ 개설학년: '6', 학점: '9' })])
    expect(data.colleges[0].departments[0].maxYear).toBe(6)
    expect(stats[0].bySemester).toHaveLength(12)
  })

  it('대학 > 학과 > 모듈을 구성하고, 대학은 정원표 순서로 둔다', () => {
    const { data } = buildCurriculum([
      row({ 학점: '9' }),
      row({ 대학: '인문대학', '학부(과)': '사학과', 모듈코드: '창업A', 학점: '9' }),
      row({ '학부(과)': '전자공학부', 모듈코드: '취업A', 학점: '9' }),
    ])
    expect(data.colleges.map((c) => c.name)).toEqual(['인문대학', '공과대학'])
    expect(data.colleges[1].departments.map((d) => d.name)).toEqual(['기계공학부', '전자공학부'])
    expect(data.colleges[0].departments[0].modules[0].career).toBe('창업')
  })
})

describe('표준 편성표(2026.12): 모듈연번·모듈개설시기', () => {
  const withCols = (rows: RawRow[]) => ({
    rows,
    sheetName: '1. 모듈편성표_입력',
    columns: [...(Object.keys(base) as ColumnKey[]), '모듈연번', '모듈개설시기'] as ColumnKey[],
    missingColumns: [],
  })

  it('모듈개설시기 표기를 해석한다', () => {
    expect(parseOpenTerm('2026.1학기')).toEqual({ year: 2026, semester: 1 })
    expect(parseOpenTerm('2027 - 2')).toEqual({ year: 2027, semester: 2 })
    expect(parseOpenTerm('2026학년도 2학기')).toEqual({ year: 2026, semester: 2 })
    expect(parseOpenTerm('2026.2')).toEqual({ year: 2026, semester: 2 })
    expect(parseOpenTerm('내년')).toBeNull()
    expect(parseOpenTerm('2026.3학기')).toBeNull()
  })

  it('모듈에 연번과 개설시기를 담는다', () => {
    const r = buildCurriculum(withCols([row({ 모듈연번: '7', 모듈개설시기: '2027.1학기' }), row({ 교과목명: '열역학', 학수번호: '101', 모듈연번: '7', 모듈개설시기: '2027.1학기' })]))
    const m = r.data.colleges[0].departments[0].modules[0]
    expect(m.seq).toBe(7)
    expect(m.openTerm).toEqual({ year: 2027, semester: 1 })
    expect(r.issues.filter((i) => i.message.includes('모듈연번') || i.message.includes('모듈개설시기'))).toEqual([])
  })

  it('형식 오류·모듈 안 불일치·연번 중복·개설시기 누락을 알린다', () => {
    const r = buildCurriculum(
      withCols([
        row({ 모듈연번: '1', 모듈개설시기: '2027.1학기' }),
        row({ 교과목명: '열역학', 학수번호: '101', 모듈연번: '1', 모듈개설시기: '2027.2학기' }),
        row({ 모듈코드: '취업A', 모듈명: '현장', 모듈연번: '1', 모듈개설시기: '언젠가' }),
        row({ 모듈코드: '창업A', 모듈명: '창업', 모듈연번: '삼' }),
      ]),
    )
    const msgs = r.issues.map((i) => `${i.severity}:${i.message}`)
    expect(msgs.some((m) => m.startsWith('warning') && m.includes('모듈개설시기 값이'))).toBe(true)
    expect(msgs.some((m) => m.startsWith('warning') && m.includes("'언젠가'"))).toBe(true)
    expect(msgs.some((m) => m.startsWith('warning') && m.includes("모듈연번 '삼'"))).toBe(true)
    expect(msgs.some((m) => m.startsWith('warning') && m.includes('모듈연번 1이(가) 여러 모듈'))).toBe(true)
    expect(msgs.filter((m) => m.startsWith('info') && m.includes('모듈개설시기가 비어')).length).toBe(2)
    expect(r.issues.filter((i) => i.severity === 'error')).toEqual([])
  })

  it('예전 양식(두 컬럼 없음)은 그대로 읽고 개설시기 누락을 알리지 않는다', () => {
    const r = buildCurriculum([row()])
    expect(r.data.colleges[0].departments[0].modules[0].openTerm).toBeUndefined()
    expect(r.issues.filter((i) => i.message.includes('모듈개설시기'))).toEqual([])
  })
})

describe('이수구분', () => {
  it('전필·전선(약어와 전체 이름)만 받는다', () => {
    const r = buildCurriculum([
      row({ 학수번호: '201', 이수구분: '전필' }),
      row({ 학수번호: '202', 이수구분: '전공선택' }),
    ])
    expect(r.issues.filter((i) => i.severity === 'error')).toEqual([])
    const cats = r.data.colleges[0].departments[0].modules[0].courses.map((c) => c.category)
    expect(cats).toEqual(['전필', '전선'])
  })

  it.each(['전공기초', '전기', '일반선택', '일선', '교양'])("'%s'는 오류로 표시한다", (value) => {
    const r = buildCurriculum([row({ 학수번호: '301', 이수구분: value })])
    const errs = r.issues.filter((i) => i.severity === 'error' && i.message.includes('이수구분'))
    expect(errs).toHaveLength(1)
    expect(errs[0].message).toContain('전필(전공필수)·전선(전공선택)만')
  })
})
