/** 공개본에 학과 반영 (서버 공개 반영과 입력 화면 미리보기가 같은 규칙을 쓴다) */
import type { CurriculumData, CurriculumMeta, Department } from '../types/curriculum.js'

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
