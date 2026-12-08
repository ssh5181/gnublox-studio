/**
 * 단과대학·학과를 공식 순서(src/content/collegeOrder.ts)대로 정렬한다.
 * 서버 공개 반영과 브라우저 화면이 같은 규칙을 쓰도록 이 파일 한 곳에 둔다.
 */
import { COLLEGE_ORDER, DEPARTMENT_ORDER } from '../content/collegeOrder.js'
import type { College, CurriculumData } from '../types/curriculum.js'

/** 이름 비교용: 공백(전각 포함)과 각주 표시(*)를 무시한다 */
const norm = (s: string) => s.replace(/[\s　*]/g, '')

const collegeRanks = new Map(COLLEGE_ORDER.map((name, i) => [norm(name), i]))
const deptRanks = new Map(
  Object.entries(DEPARTMENT_ORDER).map(([college, names]) => {
    const ranks = new Map<string, number>()
    names.forEach((n, i) => {
      if (!ranks.has(norm(n))) ranks.set(norm(n), i)
    })
    return [norm(college), ranks] as const
  }),
)

/** 공식 목록에 있는 단과대학인가 */
export const isKnownCollege = (name: string) => collegeRanks.has(norm(name))

/** 단과대학 순위 (목록에 없으면 Infinity → 맨 뒤) */
export const collegeRank = (name: string) => collegeRanks.get(norm(name)) ?? Infinity

/**
 * 대학 안에서의 학과 순위. 이름이 목록과 같으면 그 자리, 아니면 목록 이름으로 시작하는 것 중 가장 긴 것의 자리
 * (예: '영어영문학부 영어전공' → '영어영문학부 영어전공', '경영학부 ○○전공' → '경영학부'). 없으면 Infinity.
 */
export function departmentRank(college: string, name: string): number {
  const ranks = deptRanks.get(norm(college))
  if (!ranks) return Infinity
  const n = norm(name)
  const exact = ranks.get(n)
  if (exact !== undefined) return exact
  let best = Infinity
  let bestLen = 0
  for (const [key, rank] of ranks) {
    if (key.length > bestLen && n.startsWith(key)) {
      best = rank
      bestLen = key.length
    }
  }
  return best
}

const byRank = (a: number, b: number) => (a === b ? 0 : a < b ? -1 : 1)

/** 단과대학 → 학과 순서 비교. 같은 순위끼리는 0 (정렬이 안정적이라 입력 순서가 유지된다) */
export function compareDepartments(a: { college: string; name: string }, b: { college: string; name: string }): number {
  return (
    byRank(collegeRank(a.college), collegeRank(b.college)) ||
    (norm(a.college) === norm(b.college) ? 0 : unknownCollegeOrder(a.college, b.college)) ||
    byRank(departmentRank(a.college, a.name), departmentRank(b.college, b.name))
  )
}

// 둘 다 목록에 없는 서로 다른 대학은 순위가 같으므로, 같은 대학 학과가 흩어지지 않게 이름순으로 묶는다
const unknownCollegeOrder = (a: string, b: string) => (isKnownCollege(a) ? 0 : a.localeCompare(b, 'ko'))

/** 학과 목록을 공식 순서로 (원본은 그대로) */
export const sortDepartments = <T extends { college: string; name: string }>(list: readonly T[]): T[] => [...list].sort(compareDepartments)

/** 같은 정렬을 key로 꺼낸 학과 정보에 적용 (예: 일괄 업로드 결과의 d.dept) */
export const sortBy = <T>(list: readonly T[], key: (x: T) => { college: string; name: string }): T[] =>
  [...list].sort((a, b) => compareDepartments(key(a), key(b)))

/** 대학 목록과 각 대학의 학과 목록을 공식 순서로 */
export function sortColleges(colleges: readonly College[]): College[] {
  return [...colleges]
    .sort((a, b) => byRank(collegeRank(a.name), collegeRank(b.name)) || unknownCollegeOrder(a.name, b.name))
    .map((c) => ({
      ...c,
      departments: [...c.departments].sort((a, b) => byRank(departmentRank(c.name, a.name), departmentRank(c.name, b.name))),
    }))
}

/** 교육과정 데이터 전체를 공식 순서로 */
export const sortCurriculum = (data: CurriculumData): CurriculumData => ({
  ...data,
  colleges: sortColleges(data.colleges),
})
