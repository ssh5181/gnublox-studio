import { CATEGORY_LABEL } from '../common/categoryColors'
import type { CourseFocus } from './viewerTypes'

const semesterText = (s: number[]) => (s.length > 1 ? '1·2학기' : `${s[0] ?? 1}학기`)

/** 로드맵 칩 위에 뜨는 과목 정보. 가로 스크롤 영역에 잘리지 않도록 fixed로 띄운다. */
export function CourseTooltip({ focus }: { focus: CourseFocus }) {
  const { course, module, rect } = focus
  if (!rect) return null
  const width = 248
  const left = Math.max(8, Math.min(window.innerWidth - width - 8, rect.left + rect.width / 2 - width / 2))
  const below = rect.bottom + 180 < window.innerHeight
  const modules = [module.code, ...course.sharedModuleCodes]
  return (
    <div
      role="tooltip"
      className="pointer-events-none fixed z-30 rounded-lg border border-ui-line bg-ui-surface p-3 text-xs text-ui-ink shadow-xl"
      style={{ left, width, ...(below ? { top: rect.bottom + 6 } : { bottom: window.innerHeight - rect.top + 6 }) }}
    >
      <div className="text-sm font-bold leading-snug">{course.name}</div>
      <dl className="mt-2 grid grid-cols-[4.5rem_1fr] gap-x-2 gap-y-1">
        <dt className="text-ui-ink-muted">학수번호</dt>
        <dd>{course.isNew ? '신설 교과목' : course.code}</dd>
        <dt className="text-ui-ink-muted">이수구분</dt>
        <dd>{CATEGORY_LABEL[course.category]}</dd>
        <dt className="text-ui-ink-muted">학점</dt>
        <dd>{course.credits}학점</dd>
        <dt className="text-ui-ink-muted">개설</dt>
        <dd>{course.year === '전학년' ? '전학년' : `${course.year}학년 ${semesterText(course.semesters)}`}</dd>
        <dt className="text-ui-ink-muted">소속 모듈</dt>
        <dd className="font-semibold">{modules.join(', ')}</dd>
      </dl>
      {course.sharedModuleCodes.length > 0 && (
        <p className="mt-2 text-[11px] text-ui-ink-muted">여러 모듈에 함께 편성된 과목입니다.</p>
      )}
    </div>
  )
}
