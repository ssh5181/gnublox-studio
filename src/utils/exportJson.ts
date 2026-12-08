import type { CurriculumData, CurriculumMeta } from '../types/curriculum'
import { sortColleges } from './collegeOrder'

/**
 * 배포용 JSON 만들기. 진단용 내부 필드(rowNumber)를 빼고 메타데이터(학년도·제목·발행처)를 반영한다.
 * Viewer 모드는 이 결과를 src/data/published-curriculum.json으로 교체해 배포한다.
 */
export function toPublishedCurriculum(
  data: CurriculumData,
  meta: Pick<CurriculumMeta, 'academicYear' | 'title' | 'publisher'>,
  now = new Date(),
): CurriculumData {
  return {
    meta: {
      schemaVersion: 1,
      // 설정 객체 전체가 들어와도 배포 메타 필드만 담는다
      academicYear: meta.academicYear,
      title: meta.title,
      publisher: meta.publisher,
      generatedAt: now.toISOString(),
    },
    colleges: sortColleges(data.colleges).map((college) => ({
      ...college,
      departments: college.departments.map((dept) => ({
        ...dept,
        modules: dept.modules.map((m) => ({
          ...m,
          courses: m.courses.map((c) => {
            const copy = { ...c }
            delete copy.rowNumber
            return copy
          }),
        })),
      })),
    })),
  }
}

export const PUBLISHED_FILE_NAME = 'published-curriculum.json'

/** 브라우저 다운로드 (서버 전송 없음) */
export function downloadJson(value: unknown, fileName = PUBLISHED_FILE_NAME) {
  const blob = new Blob([JSON.stringify(value, null, 2) + '\n'], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = fileName
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}
