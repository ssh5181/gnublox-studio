/** Viewer 모드 계산: 검색, 이수 시뮬레이터 */
import type { College, CurriculumData, Department, Module } from '../types/curriculum'

export interface SearchHit {
  dept: Department
  /** 무엇이 일치했는지 (예: '모듈 취업A 외교·통역', '교과목 영어통번역의이론과실제') */
  reasons: string[]
}

const norm = (s: string) => s.toLowerCase().replace(/\s+/g, '')

/** 학과명·모듈명·교과목명·진출분야 실시간 검색 (공백 무시, 대소문자 무시) */
export function searchCurriculum(data: CurriculumData, query: string, limitReasons = 3): SearchHit[] {
  const q = norm(query)
  if (!q) return []
  const hits: SearchHit[] = []
  for (const college of data.colleges) {
    for (const dept of college.departments) {
      const reasons: string[] = []
      if (norm(dept.name).includes(q) || norm(college.name).includes(q)) reasons.push('학과')
      for (const m of dept.modules) {
        if (norm(m.name).includes(q) || norm(m.code).includes(q)) reasons.push(`모듈 ${m.code} ${m.name}`)
        if (norm(m.destination).includes(q)) reasons.push(`진출분야 ${m.destination}`)
        for (const c of m.courses) {
          if (norm(c.name).includes(q) || norm(c.code) === q) reasons.push(`교과목 ${c.name}`)
        }
      }
      const unique = [...new Set(reasons)]
      if (unique.length) hits.push({ dept, reasons: unique.slice(0, limitReasons) })
    }
  }
  return hits
}

export function findDepartment(colleges: College[], id: string): Department | undefined {
  for (const c of colleges) for (const d of c.departments) if (d.id === id) return d
  return undefined
}

export interface ModuleProgress {
  earned: number
  required: number
  /** 0~1 */
  ratio: number
  certified: boolean
}

/**
 * 간편 이수 시뮬레이터: 선택한 과목(학과 내 key)의 학점을 모듈별로 합산.
 * 같은 과목이 여러 모듈에 편성되어 있으면 각 모듈에 모두 반영된다(공통 편성).
 */
export function moduleProgress(module: Module, selected: ReadonlySet<string>): ModuleProgress {
  const earned = module.courses.filter((c) => selected.has(c.key)).reduce((s, c) => s + c.credits, 0)
  const required = module.minCredits || module.totalCredits
  return {
    earned,
    required,
    ratio: required > 0 ? Math.min(1, earned / required) : 0,
    certified: required > 0 && earned >= required,
  }
}
