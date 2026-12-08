/** 서버 쪽 교육과정 데이터 처리: 초안 형식 검사, 공개본에 학과 반영 */
import type { Department } from '../src/types/curriculum.js'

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

export { mergeDepartments } from '../src/utils/merge.js'
