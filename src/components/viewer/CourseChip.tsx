import type { Course, Module } from '../../types/curriculum'
import { CATEGORY_COLOR } from '../common/categoryColors'
import type { CourseFocus } from './viewerTypes'

interface Props {
  course: Course
  module: Module
  bothSemesters?: boolean
  focus: CourseFocus | null
  selected: boolean
  onFocus: (f: CourseFocus | null) => void
}

/** 로드맵 과목 칩: 마우스를 올리거나 탭하면 같은 과목이 모든 모듈에서 강조된다 */
export function CourseChip({ course, module, bothSemesters, focus, selected, onFocus }: Props) {
  const instance = `${module.code}|${course.key}`
  const same = focus?.key === course.key
  const dim = focus && !same
  const toFocus = (el: HTMLElement, pinned: boolean): CourseFocus => {
    const r = el.getBoundingClientRect()
    return { key: course.key, instance, course, module, pinned, rect: { left: r.left, top: r.top, bottom: r.bottom, width: r.width } }
  }
  return (
    <button
      type="button"
      data-course-key={course.key}
      aria-pressed={focus?.pinned && focus.instance === instance}
      onMouseEnter={(e) => !focus?.pinned && onFocus(toFocus(e.currentTarget, false))}
      onMouseLeave={() => !focus?.pinned && onFocus(null)}
      onFocus={(e) => !focus?.pinned && onFocus(toFocus(e.currentTarget, false))}
      onBlur={() => !focus?.pinned && onFocus(null)}
      onClick={(e) =>
        onFocus(focus?.pinned && focus.instance === instance ? null : toFocus(e.currentTarget, true))
      }
      className={`relative z-[1] w-full rounded-md border bg-ui-surface px-1.5 py-1 text-left text-[11.5px] leading-snug shadow-sm transition ${
        same ? 'border-gnu-gold ring-2 ring-gnu-gold' : 'border-ui-line hover:border-gnu-blue'
      } ${dim ? 'opacity-35' : ''}`}
      style={{ borderLeftWidth: 4, borderLeftColor: CATEGORY_COLOR[course.category] }}
    >
      <span className="line-clamp-4 font-medium [overflow-wrap:anywhere]">{course.name}</span>
      <span className="mt-0.5 flex flex-wrap items-center gap-1 text-[10px] text-ui-ink-muted">
        <span>{course.credits}학점</span>
        {bothSemesters && <span>· 1·2학기</span>}
        {course.isNew && <span className="rounded bg-gnu-gold px-1 font-bold text-white">신설</span>}
        {course.sharedModuleCodes.length > 0 && (
          <span className="font-bold text-gnu-blue" title={`공통 편성: ${course.sharedModuleCodes.join(', ')}`}>
            ↔{course.sharedModuleCodes.length}
          </span>
        )}
      </span>
      {selected && (
        <span
          aria-label="이수 예정으로 선택함"
          className="absolute -right-1.5 -top-1.5 grid h-4 w-4 place-items-center rounded-full bg-gnu-gold text-[10px] font-bold text-white"
        >
          ✓
        </span>
      )}
    </button>
  )
}
