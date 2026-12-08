import { useMemo } from 'react'
import { formatOpenTerm } from '../../utils/openTerm'
import { STANDARD_CATEGORIES } from '../../types/curriculum'
import type { Department, Module } from '../../types/curriculum'
import { flowSegment, placeModule, roadmapColumns } from '../../utils/roadmap'
import { CareerTag } from '../common/CareerTag'
import { CAREER_COLOR } from '../common/careerColors'
import { CATEGORY_COLOR, CATEGORY_LABEL } from '../common/categoryColors'
import { CourseChip } from './CourseChip'
import type { CourseFocus } from './viewerTypes'

interface Props {
  dept: Department
  modules: Module[]
  focus: CourseFocus | null
  onFocus: (f: CourseFocus | null) => void
  selected: ReadonlySet<string>
}

/** 학기 칸 위로 흐름선을 그린다 (start: 칸 중앙부터, through: 칸 전체) */
function FlowLine({ segment, color }: { segment: 'start' | 'through' | 'end'; color: string }) {
  const left = segment === 'start' ? '50%' : '0'
  const right = segment === 'end' ? 'calc(100% - 0.75rem)' : '0'
  return <span aria-hidden className="absolute top-1/2 h-[3px] -translate-y-1/2 rounded" style={{ left, right, backgroundColor: color, opacity: 0.55 }} />
}

export function InteractiveRoadmap({ dept, modules, focus, onFocus, selected }: Props) {
  const columns = useMemo(() => roadmapColumns(dept.maxYear), [dept.maxYear])
  const rows = useMemo(() => modules.map((m) => placeModule(m, columns)), [modules, columns])
  const years = columns.length / 2
  const template = `minmax(8.5rem, 10rem) repeat(${columns.length}, minmax(5.5rem, 1fr)) minmax(7.5rem, 9.5rem)`

  return (
    <div>
      <div className="overflow-x-auto rounded-xl border border-ui-line bg-ui-surface" onScroll={() => focus && !focus.pinned && onFocus(null)}>
        <div className="grid text-sm" style={{ gridTemplateColumns: template, minWidth: `${16 + columns.length * 5.5}rem` }}>
          {/* 헤더: 학년 */}
          <div className="sticky left-0 z-[2] row-span-2 flex items-end border-b border-r border-ui-line bg-ui-surface p-2 text-xs font-bold text-ui-ink-muted">
            모듈
          </div>
          {Array.from({ length: years }, (_, y) => (
            <div key={y} className="col-span-2 border-b border-r border-ui-line bg-gnu-grey py-1 text-center text-xs font-bold text-white">
              {y + 1}학년
            </div>
          ))}
          <div className="row-span-2 flex items-end border-b border-ui-line p-2 text-xs font-bold text-ui-ink-muted">진출 분야</div>
          {columns.map((c) => (
            <div key={c.label} className="border-b border-r border-ui-line py-1 text-center text-[11px] font-semibold text-ui-ink-muted">
              {c.semester}학기
            </div>
          ))}

          {rows.map((row) => {
            const color = CAREER_COLOR[row.module.career]
            return (
              <div key={row.module.code} className="contents">
                <div className="sticky left-0 z-[2] border-b border-r border-ui-line bg-ui-surface p-2">
                  <div className="flex items-center gap-1.5">
                    <CareerTag career={row.module.career} />
                    <span className="text-sm font-extrabold">{row.module.code}</span>
                  </div>
                  <div className="mt-1 text-[12px] font-semibold leading-snug">{row.module.name}</div>
                  <div className="mt-1 text-[11px] text-ui-ink-muted">인증 {row.module.minCredits}학점</div>
                  {row.module.openTerm && <div className="text-[11px] text-ui-ink-muted">{formatOpenTerm(row.module.openTerm)} 개설</div>}
                </div>
                {row.cells.map((cell, i) => {
                  const seg = flowSegment(row, i)
                  return (
                    <div key={i} className={`relative flex flex-col justify-center gap-1.5 border-b border-ui-line p-1.5 ${i % 2 ? 'border-r' : 'border-r border-r-ui-line/40'}`}>
                      {seg !== 'none' && <FlowLine segment={seg} color={color} />}
                      {cell.map((p) => (
                        <CourseChip
                          key={p.course.key}
                          course={p.course}
                          module={row.module}
                          bothSemesters={p.bothSemesters}
                          focus={focus}
                          selected={selected.has(p.course.key)}
                          onFocus={onFocus}
                        />
                      ))}
                    </div>
                  )
                })}
                <div className="relative flex items-center border-b border-ui-line p-2 pl-4">
                  {row.firstCol >= 0 && <FlowLine segment="end" color={color} />}
                  <span
                    aria-hidden
                    className="absolute left-1 top-1/2 -translate-y-1/2 border-y-[6px] border-l-[8px] border-y-transparent"
                    style={{ borderLeftColor: color, opacity: row.firstCol >= 0 ? 0.8 : 0 }}
                  />
                  <span className="text-[12px] leading-snug">{row.module.destination || '-'}</span>
                </div>
                {row.unplaced.length > 0 && (
                  <div className="col-span-full flex flex-wrap items-center gap-1.5 border-b border-ui-line bg-ui-hover/40 px-2 py-1.5" style={{ gridColumn: '1 / -1' }}>
                    <span className="sticky left-2 text-[11px] font-semibold text-ui-ink-muted">{row.module.code} 전학년 개설</span>
                    {row.unplaced.map((c) => (
                      <div key={c.key} className="w-40">
                        <CourseChip course={c} module={row.module} focus={focus} selected={selected.has(c.key)} onFocus={onFocus} />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-ui-ink-muted">
        {STANDARD_CATEGORIES.map((c) => (
          <span key={c} className="inline-flex items-center gap-1">
            <span className="inline-block h-3 w-1 rounded" style={{ backgroundColor: CATEGORY_COLOR[c] }} />
            {CATEGORY_LABEL[c]}
          </span>
        ))}
        <span><b className="text-gnu-blue">↔</b> 여러 모듈 공통 편성</span>
        <span><b className="text-gnu-gold">✓</b> 이수 예정으로 선택한 과목</span>
        <span className="sm:ml-auto">과목에 마우스를 올리거나 눌러 보면 같은 과목이 함께 표시됩니다.</span>
      </div>
    </div>
  )
}
