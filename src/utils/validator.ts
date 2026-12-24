/**
 * 자동 계층화 및 진단 엔진.
 * RawRow[] → College[] > Department[] > Module[] > Course[] 변환과
 * 학점 미달 / 학기 병목 / 누락값 검증을 수행한다.
 */
import { COLLEGE_ORDER_SOURCE } from '../content/collegeOrder'
import { isKnownCollege, sortColleges } from './collegeOrder'
import { REQUIRED_COLUMNS } from './excelParser'
import { formatOpenTermCell, parseOpenTerm } from './openTerm'
import type {
  BuildResult,
  CareerType,
  College,
  ColumnKey,
  Course,
  CourseCategory,
  CourseLoad,
  CurriculumMeta,
  Department,
  DepartmentStats,
  Module,
  ModuleKind,
  OfferedYear,
  ParseResult,
  RawRow,
  SemesterStat,
  SplitCategory,
  ValidationIssue,
} from '../types/curriculum'

export interface ValidatorOptions {
  /** 학기 병목: 단일 학기 과목 수 기준. 전선과 모듈에만 적용 (이상이면 경고) */
  bottleneckCourseCount: number
  /** 학기 병목: 단일 학기 학점 기준. 전필·전선 각각에 적용 (이상이면 경고) */
  bottleneckCredits: number
  meta?: Partial<CurriculumMeta>
}

export const DEFAULT_OPTIONS: ValidatorOptions = {
  bottleneckCourseCount: 4,
  bottleneckCredits: 12,
}

export const DEFAULT_META: CurriculumMeta = {
  schemaVersion: 1,
  academicYear: '2027학년도',
  title: 'GNUBLOX 교육과정 가이드북',
  publisher: '경상국립대학교 교육혁신처',
  generatedAt: '',
}

/* ------------------------------ 값 정규화 ------------------------------ */

export function classifyCareer(moduleCode: string): CareerType {
  const code = moduleCode.replace(/\s+/g, '')
  if (code.startsWith('연구')) return '연구'
  if (code.startsWith('취업')) return '취업'
  if (code.startsWith('창업')) return '창업'
  return '기타'
}

export function normalizeCategory(value: string): CourseCategory | null {
  const v = value.replace(/\s+/g, '')
  if (v === '전필' || v === '전공필수') return '전필'
  if (v === '전선' || v === '전공선택') return '전선'
  return null
}

export function normalizeModuleKind(value: string): ModuleKind | null {
  const v = value.replace(/\s+/g, '')
  if (v === '필수' || v === '필수모듈') return '필수'
  if (v === '선택' || v === '선택모듈') return '선택'
  return null
}

/** '3', '3학년', '전학년' → 3 | '전학년'. 해석 불가면 null */
export function parseYear(value: string): OfferedYear | null {
  const v = value.replace(/\s+/g, '')
  if (v === '전학년' || v === '전체') return '전학년'
  const m = v.match(/^([1-6])(학년)?$/)
  return m ? Number(m[1]) : null
}

/** '1', '2', '1,2', '1/2', '양학기', '1학기' → [1] / [1, 2]. 해석 불가면 null */
export function parseSemesters(value: string): number[] | null {
  const v = value.replace(/\s+/g, '').replace(/학기/g, '')
  if (v === '양' || v === '전') return [1, 2]
  const parts = v.split(/[,/·~-]/).filter(Boolean)
  if (parts.length === 0) return null
  const nums = parts.map((p) => Number(p))
  if (nums.some((n) => n !== 1 && n !== 2)) return null
  return [...new Set(nums)].sort()
}

export function parseNumber(value: string): number | null {
  const v = value.replace(/[,\s]|학점/g, '')
  if (v === '') return null
  const n = Number(v)
  return Number.isFinite(n) ? n : null
}

export { formatOpenTerm, formatOpenTermCell, parseOpenTerm } from './openTerm'

const isYes = (v: string | undefined) => !!v && /^(o|y|yes|예|○|●|v|✓)$/i.test(v.trim())

export const isNewCourseCode = (code: string) => code.replace(/\s+/g, '') === '신설'

/** 학과 내 중복 판정 키: 학수번호 우선, 신설/공백이면 교과목명 */
export function courseKey(code: string, name: string): string {
  const c = code.replace(/\s+/g, '')
  if (c && !isNewCourseCode(c)) return `code:${c}`
  return `name:${name.replace(/\s+/g, '')}`
}

export function departmentId(college: string, department: string): string {
  return `${college}__${department}`.replace(/\s+/g, '_')
}

export const semesterLabel = (year: number, semester: number) => `${year}-${semester}`

/* ------------------------------ 빌드 ------------------------------ */

interface ModuleDraft {
  module: Module
  firstRow: number
  /** 모듈 정보 불일치 검사용 기준값 */
  ref: { name: string; kind: string; min: string; destination: string; description: string; seq: string; openTerm: string }
}

interface DeptDraft {
  college: string
  name: string
  modules: Map<string, ModuleDraft>
}

const MODULE_INFO_FIELDS: Array<[keyof ModuleDraft['ref'], ColumnKey]> = [
  ['name', '모듈명'],
  ['kind', '모듈구분'],
  ['min', '모듈최소인증학점'],
  ['destination', '진출분야(도착점)'],
  ['description', '모듈설명'],
  ['seq', '모듈연번'],
  ['openTerm', '모듈개설시기'],
]

export function buildCurriculum(
  input: ParseResult | RawRow[],
  options: Partial<ValidatorOptions> = {},
): BuildResult {
  const opts = { ...DEFAULT_OPTIONS, ...options }
  const parse: ParseResult = Array.isArray(input)
    ? { rows: input, sheetName: '', columns: [], missingColumns: [] }
    : input
  const issues: ValidationIssue[] = []

  for (const col of parse.missingColumns) {
    issues.push({
      severity: 'error',
      type: 'missing-column',
      message: `필수 컬럼 '${col}'이(가) 헤더에 없습니다.`,
    })
  }

  // 순서 보존을 위해 Map 사용 (입력 순서 = 출력 순서)
  const colleges = new Map<string, Map<string, DeptDraft>>()

  for (const row of parse.rows) {
    const v = row.values
    const get = (k: ColumnKey) => (v[k] ?? '').trim()
    const at = { rowNumber: row.rowNumber }

    // 1) 필수 값 누락 검사
    const blanks = REQUIRED_COLUMNS.filter(
      (k) => k !== '연번' && !parse.missingColumns.includes(k) && !get(k),
    )
    if (blanks.length) {
      issues.push({
        severity: 'error',
        type: 'missing-value',
        message: `${row.rowNumber}행: ${blanks.join(', ')} 값이 비어 있습니다.`,
        college: get('대학') || undefined,
        department: get('학부(과)') || undefined,
        moduleCode: get('모듈코드') || undefined,
        ...at,
      })
    }

    const collegeName = get('대학') || '(대학 미입력)'
    const deptName = get('학부(과)') || '(학부(과) 미입력)'
    const moduleCode = get('모듈코드') || '(모듈코드 미입력)'
    const ctx = { college: collegeName, department: deptName, moduleCode, ...at }

    // 2) 숫자형/값 형식 검사
    const credits = parseNumber(get('학점'))
    if (get('학점') && credits === null) {
      issues.push({ severity: 'error', type: 'invalid-number', message: `${row.rowNumber}행: 학점 '${get('학점')}'은(는) 숫자가 아닙니다.`, ...ctx })
    }
    const minCreditsRaw = get('모듈최소인증학점')
    const minCredits = parseNumber(minCreditsRaw)
    if (minCreditsRaw && minCredits === null) {
      issues.push({ severity: 'error', type: 'invalid-number', message: `${row.rowNumber}행: 모듈최소인증학점 '${minCreditsRaw}'은(는) 숫자가 아닙니다.`, ...ctx })
    }
    const year = parseYear(get('개설학년'))
    if (get('개설학년') && year === null) {
      issues.push({ severity: 'error', type: 'invalid-value', message: `${row.rowNumber}행: 개설학년 '${get('개설학년')}'을(를) 해석할 수 없습니다. (1~6 또는 전학년)`, ...ctx })
    }
    const semesters = parseSemesters(get('개설학기'))
    if (get('개설학기') && semesters === null) {
      issues.push({ severity: 'error', type: 'invalid-value', message: `${row.rowNumber}행: 개설학기 '${get('개설학기')}'을(를) 해석할 수 없습니다. (1, 2 또는 1,2)`, ...ctx })
    }
    const category = normalizeCategory(get('이수구분'))
    if (get('이수구분') && category === null) {
      issues.push({ severity: 'error', type: 'invalid-value', message: `${row.rowNumber}행: 이수구분 '${get('이수구분')}'은(는) 쓸 수 없습니다. 경상국립대학교 전공 교과목 이수구분은 전필(전공필수)·전선(전공선택)만 씁니다.`, ...ctx })
    }
    const seqRaw = get('모듈연번')
    const seq = parseNumber(seqRaw)
    if (seqRaw && (seq === null || !Number.isInteger(seq) || seq < 1)) {
      issues.push({ severity: 'warning', type: 'invalid-number', message: `${row.rowNumber}행: 모듈연번 '${seqRaw}'은(는) 1 이상의 정수가 아닙니다.`, ...ctx })
    }
    const openTermRaw = get('모듈개설시기')
    const openTerm = parseOpenTerm(openTermRaw)
    if (openTermRaw && openTerm === null) {
      issues.push({ severity: 'warning', type: 'invalid-value', message: `${row.rowNumber}행: 모듈개설시기 '${openTermRaw}'을(를) 해석할 수 없습니다. (예: 2027.1학기)`, ...ctx })
    }
    const kind = normalizeModuleKind(get('모듈구분'))
    if (get('모듈구분') && kind === null) {
      issues.push({ severity: 'warning', type: 'invalid-value', message: `${row.rowNumber}행: 모듈구분 '${get('모듈구분')}'은(는) 필수/선택이 아닙니다.`, ...ctx })
    }

    // 3) 계층 배치
    let deptMap = colleges.get(collegeName)
    if (!deptMap) colleges.set(collegeName, (deptMap = new Map()))
    let dept = deptMap.get(deptName)
    if (!dept) deptMap.set(deptName, (dept = { college: collegeName, name: deptName, modules: new Map() }))

    let draft = dept.modules.get(moduleCode)
    const ref = {
      name: get('모듈명'),
      kind: get('모듈구분'),
      min: minCreditsRaw,
      destination: get('진출분야(도착점)'),
      description: get('모듈설명'),
      seq: seq !== null && Number.isInteger(seq) && seq >= 1 ? String(seq) : '',
      openTerm: openTerm ? formatOpenTermCell(openTerm) : '',
    }
    if (!draft) {
      draft = {
        firstRow: row.rowNumber,
        ref,
        module: {
          code: moduleCode,
          name: ref.name,
          kind: kind ?? '선택',
          career: classifyCareer(moduleCode),
          minCredits: minCredits ?? 0,
          totalCredits: 0,
          destination: ref.destination,
          description: ref.description,
          ...(ref.seq ? { seq: Number(ref.seq) } : {}),
          ...(openTerm ? { openTerm } : {}),
          courses: [],
        },
      }
      dept.modules.set(moduleCode, draft)
    } else {
      // 모듈코드별 모듈 정보(설명 등) 불일치 감지
      for (const [field, col] of MODULE_INFO_FIELDS) {
        if (ref[field] && draft.ref[field] && ref[field] !== draft.ref[field]) {
          issues.push({
            severity: 'warning',
            type: 'module-info-mismatch',
            message: `${row.rowNumber}행: 모듈 ${moduleCode}의 ${col} 값이 ${draft.firstRow}행과 다릅니다.`,
            ...ctx,
          })
        }
        // 첫 행이 비어 있었으면 뒤 행 값으로 보완
        if (!draft.ref[field] && ref[field]) draft.ref[field] = ref[field]
      }
      const m = draft.module
      m.name ||= draft.ref.name
      m.destination ||= draft.ref.destination
      m.description ||= draft.ref.description
      if (!m.minCredits && minCredits) m.minCredits = minCredits
      if (m.seq === undefined && draft.ref.seq) m.seq = Number(draft.ref.seq)
      if (!m.openTerm && openTerm) m.openTerm = openTerm
    }

    const name = get('교과목명')
    if (!name && !get('학수번호')) continue
    const code = get('학수번호')
    const course: Course = {
      key: courseKey(code, name),
      code,
      name,
      category: category ?? '기타',
      credits: credits ?? 0,
      year: year ?? '전학년',
      semesters: semesters ?? [],
      isNew: isNewCourseCode(code),
      isCoreInModule: isYes(v['모듈내필수']),
      sharedModuleCodes: [],
      rowNumber: row.rowNumber,
    }
    draft.module.courses.push(course)
  }

  // 모듈연번 중복: 서로 다른 모듈이 같은 번호를 쓰면 경고
  const seqOwners = new Map<number, string[]>()
  for (const [collegeName, deptMap] of colleges) {
    for (const [, d] of deptMap) {
      for (const draft of d.modules.values()) {
        const m = draft.module
        if (m.seq !== undefined) seqOwners.set(m.seq, [...(seqOwners.get(m.seq) ?? []), `${d.name} ${m.code}`])
        if (parse.columns.includes('모듈개설시기') && !m.openTerm) {
          issues.push({
            severity: 'info',
            type: 'missing-value',
            message: `모듈 ${m.code}(${m.name})의 모듈개설시기가 비어 있습니다. (예: 2027.1학기)`,
            college: collegeName,
            department: d.name,
            moduleCode: m.code,
            rowNumber: draft.firstRow,
          })
        }
      }
    }
  }
  for (const [seq, owners] of seqOwners) {
    if (owners.length < 2) continue
    issues.push({ severity: 'warning', type: 'invalid-value', message: `모듈연번 ${seq}이(가) 여러 모듈(${owners.join(', ')})에 쓰였습니다.` })
  }

  // 4) 후처리: 학점 합계, 중복 과목 매핑, 학점 미달, 학기 통계·병목
  const resultColleges: College[] = []
  const stats: DepartmentStats[] = []
  let moduleCount = 0
  let uniqueCourseCount = 0
  let placementCount = 0

  for (const [collegeName, deptMap] of colleges) {
    // 정원표에 없는 대학 이름: 학과마다 경고 (공개는 막지 않음)
    if (collegeName !== '(대학 미입력)' && !isKnownCollege(collegeName)) {
      for (const [, d] of deptMap) issues.push({
        severity: 'warning',
        type: 'invalid-value',
        message: `단과대학 '${collegeName}'은(는) ${COLLEGE_ORDER_SOURCE}에 없는 이름입니다. 표기를 확인해 주세요. (목록에서는 정원표의 대학들 뒤에 놓입니다)`,
        college: collegeName,
        department: d.name,
      })
    }
    const departments: Department[] = []
    for (const [, d] of deptMap) {
      const modules = [...d.modules.values()].map((x) => x.module)
      const id = departmentId(d.college, d.name)

      // 중복 과목 매핑
      const keyToModules = new Map<string, string[]>()
      for (const m of modules) {
        for (const c of m.courses) {
          const list = keyToModules.get(c.key) ?? []
          if (!list.includes(m.code)) list.push(m.code)
          keyToModules.set(c.key, list)
        }
      }
      for (const m of modules) {
        m.totalCredits = m.courses.reduce((s, c) => s + c.credits, 0)
        for (const c of m.courses) {
          c.sharedModuleCodes = (keyToModules.get(c.key) ?? []).filter((code) => code !== m.code)
        }
        if (m.minCredits > 0 && m.totalCredits < m.minCredits) {
          issues.push({
            severity: 'warning',
            type: 'credit-shortage',
            message: `모듈 ${m.code}(${m.name}) 편성 학점 ${m.totalCredits}학점이 최소인증학점 ${m.minCredits}학점보다 적습니다.`,
            college: collegeName,
            department: d.name,
            moduleCode: m.code,
          })
        }
      }

      // 학기 통계 (학과 내 중복 제거 교과목 기준)
      const unique = new Map<string, Course>()
      for (const m of modules) for (const c of m.courses) if (!unique.has(c.key)) unique.set(c.key, c)
      uniqueCourseCount += unique.size
      placementCount += modules.reduce((s, m) => s + m.courses.length, 0)
      moduleCount += modules.length

      const maxYear = Math.max(
        4,
        ...[...unique.values()].map((c) => (typeof c.year === 'number' ? c.year : 0)),
      )
      const bySemester = computeSemesterStats([...unique.values()], maxYear)
      stats.push({ departmentId: id, college: collegeName, department: d.name, bySemester })

      for (const s of bySemester) {
        const over = overCategories(s, opts)
        if (over.length) {
          issues.push({
            severity: 'warning',
            type: 'semester-bottleneck',
            message: `${BOTTLENECK_MEANING}: ${d.name} ${s.label}학기에 ${over
              .map((k) => `${k} ${s.byCategory[k].courseCount}과목 ${s.byCategory[k].credits}학점이 몰려 있습니다. ${CATEGORY_NOTE[k]}`)
              .join(' 또한 ')}`,
            college: collegeName,
            department: d.name,
            semesterLabel: s.label,
            overCategories: over,
          })
        }
      }
      // 모듈 내 병목: 한 모듈의 과목이 한 학기에 기준 이상 몰린 경우.
      // 몰린 과목이 모두 전필이면 모듈과 상관없이 듣는 과목이고, 전필 부담은 위에서 학점으로 판단하므로 알리지 않는다.
      for (const m of modules) {
        for (const s of computeSemesterStats(m.courses, maxYear)) {
          const { 전필: required, 전선: elective } = s.byCategory
          if (s.courseCount >= opts.bottleneckCourseCount && required.courseCount < s.courseCount) {
            issues.push({
              severity: 'warning',
              type: 'semester-bottleneck',
              message: `${BOTTLENECK_MEANING}: 모듈 ${m.code}의 과목 ${s.courseCount}개(전필 ${required.courseCount}, 전선 ${elective.courseCount})가 ${s.label}학기에 몰려 있습니다. 이 학기에 다 듣지 못하면 모듈 이수가 늦어질 수 있습니다.`,
              college: collegeName,
              department: d.name,
              moduleCode: m.code,
              semesterLabel: s.label,
            })
          }
        }
      }

      departments.push({ id, name: d.name, college: collegeName, modules, maxYear })
    }
    resultColleges.push({ name: collegeName, departments })
  }

  const meta: CurriculumMeta = {
    ...DEFAULT_META,
    ...opts.meta,
    schemaVersion: 1,
    generatedAt: opts.meta?.generatedAt ?? new Date().toISOString(),
  }

  return {
    // 입력 순서와 관계없이 단과대학·학과는 공식 순서(정원표)로
    data: { meta, colleges: sortColleges(resultColleges) },
    issues,
    stats,
    summary: {
      colleges: resultColleges.length,
      departments: resultColleges.reduce((s, c) => s + c.departments.length, 0),
      modules: moduleCount,
      courses: uniqueCourseCount,
      placements: placementCount,
    },
  }
}

/** 병목 경고의 뜻: 개설을 막지 않으며, 학생 부담을 확인해 달라는 요청 */
export const BOTTLENECK_MEANING = '개설 가능, 학생 부담 확인'

const CATEGORY_NOTE: Record<SplitCategory, string> = {
  전필: '전필은 모든 학생이 들어야 하는 과목입니다.',
  전선: '전선은 골라 듣는 과목이지만, 이 학기에 듣지 못하면 모듈 이수가 늦어질 수 있습니다.',
}

/**
 * 그 학기에 기준을 넘은 이수구분. 전필과 전선은 합치지 않고 따로 본다.
 * 전필은 1학점 과목이 많은 학과에서 과목 수만으로 걸리지 않도록 학점으로만 판단한다.
 */
export function overCategories(
  stat: SemesterStat,
  limits: Pick<ValidatorOptions, 'bottleneckCourseCount' | 'bottleneckCredits'>,
): SplitCategory[] {
  return (['전필', '전선'] as const).filter((k) => {
    const load = stat.byCategory[k]
    return load.credits >= limits.bottleneckCredits || (k === '전선' && load.courseCount >= limits.bottleneckCourseCount)
  })
}

const loadOf = (courses: Course[]): CourseLoad => ({
  courseCount: courses.length,
  credits: courses.reduce((sum, c) => sum + c.credits, 0),
})

/** 학년-학기 슬롯별 과목 수/학점. 전학년 과목은 슬롯에 넣지 않고, 양학기 과목은 두 학기 모두에 집계 */
export function computeSemesterStats(courses: Course[], maxYear = 4): SemesterStat[] {
  const out: SemesterStat[] = []
  for (let y = 1; y <= maxYear; y++) {
    for (const s of [1, 2]) {
      const inSlot = courses.filter((c) => c.year === y && c.semesters.includes(s))
      out.push({
        year: y,
        semester: s,
        label: semesterLabel(y, s),
        ...loadOf(inSlot),
        byCategory: {
          전필: loadOf(inSlot.filter((c) => c.category === '전필')),
          전선: loadOf(inSlot.filter((c) => c.category === '전선')),
        },
      })
    }
  }
  return out
}
