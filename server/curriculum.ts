/** 서버 쪽 교육과정 데이터 처리: 초안 형식 검사, 공개본에 학과 반영 */
import type { CurriculumData, CurriculumMeta, Department } from '../src/types/curriculum.js'

const isStr = (v: unknown): v is string => typeof v === 'string'
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)

/** 클라이언트가 보낸 학과 데이터의 형식을 확인한다. 문제가 있으면 이유를, 없으면 null */
export function checkDepartmentShape(value: unknown): string | null {
  const d = value as Department
  if (!d || typeof d !== 'object') return '학과 데이터가 비어 있습니다.'
  if (!isStr(d.id) || !isStr(d.name) || !isStr(d.college) || !d.id || !d.name || !d.college) return '학과 ID·이름·대학이 필요합니다.'
  if (!isNum(d.maxYear) || d.maxYear < 1 || d.maxYear > 6) return `${d.name}: 최대 학년이 올바르지 않습니다.`
  if (!Array.isArray(d.modules) || d.modules.length === 0) return `${d.name}: 모듈이 없습니다.`
  for (const m of d.modules) {
    if (!isStr(m.code) || !isStr(m.name) || !isNum(m.minCredits) || !isNum(m.totalCredits) || !Array.isArray(m.courses)) {
      return `${d.name}: 모듈 형식이 올바르지 않습니다.`
    }
    for (const c of m.courses) {
      if (!isStr(c.key) || !isStr(c.name) || !isNum(c.credits) || !Array.isArray(c.semesters) || !Array.isArray(c.sharedModuleCodes)) {
        return `${d.name} ${m.code}: 교과목 형식이 올바르지 않습니다.`
      }
    }
  }
  return null
}

/** 진단용 필드(rowNumber)를 빼고 저장한다 */
export function stripDiagnostics(d: Department): Department {
  return {
    ...d,
    modules: d.modules.map((m) => ({
      ...m,
      courses: m.courses.map((c) => {
        const copy = { ...c }
        delete copy.rowNumber
        return copy
      }),
    })),
  }
}

/**
 * 공개본에 학과들을 반영한다. 같은 ID의 학과는 그 자리에서 교체하고, 새 학과는 해당 대학 끝에 붙인다.
 * 대학이 없으면 새로 만든다.
 */
export function mergeDepartments(
  base: CurriculumData,
  departments: Department[],
  meta: Partial<Pick<CurriculumMeta, 'academicYear' | 'title' | 'publisher'>> = {},
  now = new Date(),
): CurriculumData {
  const colleges = base.colleges.map((c) => ({ ...c, departments: [...c.departments] }))
  for (const dept of departments) {
    // 다른 대학에 같은 ID가 있으면 (대학 이름이 바뀐 경우 등) 먼저 뺀다
    for (const c of colleges) {
      const i = c.departments.findIndex((d) => d.id === dept.id)
      if (i >= 0 && c.name !== dept.college) c.departments.splice(i, 1)
    }
    let college = colleges.find((c) => c.name === dept.college)
    if (!college) {
      college = { name: dept.college, departments: [] }
      colleges.push(college)
    }
    const i = college.departments.findIndex((d) => d.id === dept.id)
    if (i >= 0) college.departments[i] = dept
    else college.departments.push(dept)
  }
  return {
    meta: {
      schemaVersion: 1,
      academicYear: meta.academicYear ?? base.meta.academicYear,
      title: meta.title ?? base.meta.title,
      publisher: meta.publisher ?? base.meta.publisher,
      generatedAt: now.toISOString(),
    },
    colleges: colleges.filter((c) => c.departments.length > 0),
  }
}
