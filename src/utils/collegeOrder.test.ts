import { describe, expect, it } from 'vitest'
import { COLLEGE_ORDER } from '../content/collegeOrder'
import type { College, CurriculumData, Department } from '../types/curriculum'
import { buildBatch } from './batch'
import { collegeRank, departmentRank, isKnownCollege, sortColleges, sortDepartments } from './collegeOrder'
import { toPublishedCurriculum } from './exportJson'
import { mergeDepartments } from './merge'
import { buildCurriculum } from './validator'

const dept = (college: string, name: string): Department => ({
  id: `${college}-${name}`,
  name,
  college,
  modules: [],
  maxYear: 4,
})
const names = (colleges: College[]) => colleges.map((c) => c.name)

describe('단과대학 공식 순서 (2027 정원표)', () => {
  it('정원표 순서를 담고 있다', () => {
    expect(COLLEGE_ORDER[0]).toBe('인문대학')
    expect(COLLEGE_ORDER.indexOf('공과대학')).toBeLessThan(COLLEGE_ORDER.indexOf('농업생명과학대학'))
    expect(COLLEGE_ORDER.at(-1)).toBe('자율전공학부')
    expect(new Set(COLLEGE_ORDER).size).toBe(COLLEGE_ORDER.length)
  })

  it('공백·전각 공백은 무시하고 비교한다', () => {
    expect(isKnownCollege(' 인문 대학 ')).toBe(true)
    expect(isKnownCollege('AI대학　')).toBe(true)
    expect(isKnownCollege('미래대학')).toBe(false)
    expect(collegeRank('미래대학')).toBe(Infinity)
  })

  it('학과는 정원표 모집단위 순서, 전공 이름은 학부 자리(또는 전공 자리)를 따른다', () => {
    expect(departmentRank('인문대학', '영어영문학부 영어전공')).toBeLessThan(departmentRank('인문대학', '국어국문학과'))
    expect(departmentRank('인문대학', '영어영문학부 영어영문학전공')).toBeLessThan(departmentRank('인문대학', '영어영문학부 영어전공'))
    expect(departmentRank('경영대학', '경영학부 새전공')).toBe(departmentRank('경영대학', '경영학부'))
    expect(departmentRank('인문대학', '없는학과')).toBe(Infinity)
  })

  it('대학·학과를 정렬하고, 모르는 대학·학과는 뒤에 입력 순서대로 둔다', () => {
    const sorted = sortColleges([
      { name: '미래대학', departments: [dept('미래대학', 'B')] },
      {
        name: '공과대학',
        departments: [dept('공과대학', '화학공학과'), dept('공과대학', '새학과'), dept('공과대학', '기계공학부')],
      },
      { name: '인문대학', departments: [dept('인문대학', '사학과')] },
    ])
    expect(names(sorted)).toEqual(['인문대학', '공과대학', '미래대학'])
    expect(sorted[1].departments.map((d) => d.name)).toEqual(['기계공학부', '화학공학과', '새학과'])
  })

  it('학과 목록(일괄 업로드 결과 등)도 대학 → 학과 순서로', () => {
    const list = [dept('미래대학', 'X'), dept('사범대학', '체육교육과'), dept('인문대학', '철학과'), dept('사범대학', '교육학과')]
    expect(sortDepartments(list).map((d) => d.name)).toEqual(['철학과', '교육학과', '체육교육과', 'X'])
  })
})

describe('규칙이 적용되는 곳', () => {
  const base: CurriculumData = {
    meta: {
      schemaVersion: 1,
      academicYear: '2027',
      title: 't',
      publisher: 'p',
      generatedAt: '',
    },
    colleges: [{ name: '공과대학', departments: [dept('공과대학', '토목공학과')] }],
  }

  it('공개 반영: 새 대학·학과가 붙어도 공식 순서', () => {
    const next = mergeDepartments(base, [dept('인문대학', '사학과'), dept('공과대학', '건축학과')])
    expect(names(next.colleges)).toEqual(['인문대학', '공과대학'])
    expect(next.colleges[1].departments.map((d) => d.name)).toEqual(['건축학과', '토목공학과'])
  })

  it('내보내기 JSON도 공식 순서', () => {
    const data = {
      ...base,
      colleges: [...base.colleges, { name: '인문대학', departments: [dept('인문대학', '사학과')] }],
    }
    expect(names(toPublishedCurriculum(data, base.meta).colleges)).toEqual(['인문대학', '공과대학'])
  })

  const row = (n: number, college: string, deptName: string) => ({
    rowNumber: n,
    values: {
      연번: String(n),
      대학: college,
      '학부(과)': deptName,
      모듈구분: '필수',
      모듈코드: '연구A',
      모듈명: 'm',
      모듈최소인증학점: '3',
      학수번호: String(100 + n),
      교과목명: `c${n}`,
      이수구분: '전필',
      학점: '3',
      개설학년: '2',
      개설학기: '1',
      '진출분야(도착점)': 'd',
      모듈설명: 'x',
    },
  })
  const parsed = (rows: ReturnType<typeof row>[]) =>
    ({
      rows,
      columns: Object.keys(rows[0].values),
      missingColumns: [],
      sheetName: 's',
    }) as never

  it('검증 엔진: 입력 순서와 관계없이 정렬하고, 정원표에 없는 대학은 경고', () => {
    const r = buildCurriculum(parsed([row(3, '미래대학', 'X'), row(4, '공과대학', '화학공학과'), row(5, '인문대학', '사학과'), row(6, '공과대학', '건축학과')]))
    expect(names(r.data.colleges)).toEqual(['인문대학', '공과대학', '미래대학'])
    expect(r.data.colleges[1].departments.map((d) => d.name)).toEqual(['건축학과', '화학공학과'])
    const warn = r.issues.filter((i) => i.message.includes('없는 이름입니다'))
    expect(warn).toHaveLength(1)
    expect(warn[0]).toMatchObject({
      severity: 'warning',
      college: '미래대학',
      department: 'X',
    })
  })

  it('일괄 업로드 결과: 파일 순서가 아니라 공식 순서', () => {
    const files = [
      {
        id: 'f1',
        name: 'a.xlsx',
        origin: 'upload',
        parsed: parsed([row(3, '사범대학', '교육학과')]),
      },
      {
        id: 'f2',
        name: 'b.xlsx',
        origin: 'upload',
        parsed: parsed([row(3, '인문대학', '사학과')]),
      },
    ] as never
    const b = buildBatch(files, base)
    expect(b.depts.map((d) => d.dept.college)).toEqual(['인문대학', '사범대학'])
    expect(b.depts.find((d) => d.dept.college === '사범대학')?.issues.some((i) => i.message.includes('정원표'))).toBe(false)
  })
})
