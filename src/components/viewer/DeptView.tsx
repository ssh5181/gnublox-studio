import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useEditor } from '../../editor/editorContext'
import type { Department, Module } from '../../types/curriculum'
import { moduleProgress } from '../../utils/viewer'
import { CareerFilter } from './CareerFilter'
import { CourseTooltip } from './CourseTooltip'
import { InteractiveRoadmap } from './InteractiveRoadmap'
import { ModuleSimulator } from './ModuleSimulator'
import type { CareerFilterValue, CourseFocus } from './viewerTypes'
import { JinuSay } from '../common/Jinu'

interface Props {
  dept: Department
  selectedKeys: string[]
  onSelectedChange: (keys: string[]) => void
  onPrint: () => void
}

export function DeptView({ dept, selectedKeys, onSelectedChange, onPrint }: Props) {
  const [career, setCareer] = useState<CareerFilterValue>('전체')
  const [focus, setFocus] = useState<CourseFocus | null>(null)
  const selected = useMemo(() => new Set(selectedKeys), [selectedKeys])
  const { canEdit } = useEditor()

  // 고정된 툴팁은 바깥을 누르거나 Esc를 누르면 닫는다
  useEffect(() => {
    if (!focus?.pinned) return
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent && e.key !== 'Escape') return
      if (e.type === 'pointerdown' && (e.target as Element).closest('[data-course-key]')) return
      setFocus(null)
    }
    const hideTip = () => setFocus((f) => (f ? { ...f, rect: undefined } : f))
    window.addEventListener('pointerdown', close)
    window.addEventListener('keydown', close)
    window.addEventListener('scroll', hideTip, true)
    return () => {
      window.removeEventListener('pointerdown', close)
      window.removeEventListener('keydown', close)
      window.removeEventListener('scroll', hideTip, true)
    }
  }, [focus?.pinned])

  const modules = career === '전체' ? dept.modules : dept.modules.filter((m) => m.career === career)
  const allCourses = new Map(dept.modules.flatMap((m) => m.courses.map((c) => [c.key, c] as const)))
  const selectedCredits = selectedKeys.reduce((s, k) => s + (allCourses.get(k)?.credits ?? 0), 0)
  const certified = dept.modules.filter((m) => moduleProgress(m, selected).certified)

  const toggle = (key: string) =>
    onSelectedChange(selected.has(key) ? selectedKeys.filter((k) => k !== key) : [...selectedKeys, key])

  return (
    <div className="min-w-0">
      <header className="flex flex-wrap items-end gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-gnu-blue">{dept.college}</p>
          <h1 className="mt-0.5 text-2xl font-extrabold leading-tight">{dept.name}</h1>
          <p className="mt-1 text-sm text-ui-ink-muted">
            GNUBLOX 모듈 {dept.modules.length}개 · 교과목 {allCourses.size}개
          </p>
        </div>
        {canEdit(dept.id) && (
          <Link
            to={`/studio?dept=${encodeURIComponent(dept.id)}`}
            className="inline-flex items-center gap-1.5 rounded-lg border-2 border-gnu-gold px-3.5 py-1.5 text-sm font-bold text-gnu-gold hover:bg-gnu-gold/10"
          >
            이 학과 수정하기
          </Link>
        )}
        <button
          type="button"
          onClick={onPrint}
          className="inline-flex items-center gap-1.5 rounded-lg bg-gnu-blue px-3.5 py-2 text-sm font-bold text-white shadow-sm hover:brightness-110"
        >
          <svg viewBox="0 0 20 20" className="h-4 w-4" aria-hidden>
            <path fill="currentColor" d="M10 2a1 1 0 0 1 1 1v7.6l2.3-2.3a1 1 0 1 1 1.4 1.4l-4 4a1 1 0 0 1-1.4 0l-4-4a1 1 0 0 1 1.4-1.4L9 10.6V3a1 1 0 0 1 1-1ZM4 15a1 1 0 0 1 1 1v1h10v-1a1 1 0 1 1 2 0v2a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-2a1 1 0 0 1 1-1Z" />
          </svg>
          현재 학과 PDF 저장
        </button>
      </header>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <span className="text-sm font-semibold">진로 유형</span>
        <CareerFilter modules={dept.modules} value={career} onChange={setCareer} />
      </div>

      <section className="mt-6">
        <h2 className="mb-2 text-lg font-bold">이수체계도</h2>
        <InteractiveRoadmap dept={dept} modules={modules} focus={focus} onFocus={setFocus} selected={selected} />
      </section>

      <section className="mt-8">
        <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-2">
          <h2 className="text-lg font-bold">모듈 구성과 이수 시뮬레이터</h2>
          <div className="flex items-center gap-3 text-sm sm:ml-auto">
            <span>
              선택 <b>{selectedKeys.length}</b>과목 · <b>{selectedCredits}</b>학점 · 인증 충족{' '}
              <b className="text-gnu-gold">{certified.length}</b>개 모듈
            </span>
            <button
              type="button"
              disabled={selectedKeys.length === 0}
              onClick={() => onSelectedChange([])}
              className="rounded border border-ui-line px-2 py-1 text-xs font-semibold hover:bg-ui-hover disabled:opacity-40"
            >
              초기화
            </button>
          </div>
        </div>
        <JinuSay pose="study" className="mb-4">
          <SimulatorTip modules={dept.modules} selected={selected} />
        </JinuSay>
        <ModuleSimulator modules={modules} selected={selected} onToggle={toggle} focus={focus} onFocus={setFocus} />
        <p className="mt-3 text-xs text-ui-ink-muted">
          시뮬레이터는 참고용입니다. 여러 모듈에 공통 편성된 과목(↔)은 각 모듈에 모두 반영해 계산하며, 실제 인정 여부는 학사 규정을 따릅니다.
          선택한 과목은 이 브라우저에만 저장됩니다.
        </p>
      </section>

      {focus?.rect && <CourseTooltip focus={focus} />}
    </div>
  )
}

/** 지누(설명)가 시뮬레이터 결과를 한 줄로 알려 준다 */
function SimulatorTip({ modules, selected }: { modules: Module[]; selected: ReadonlySet<string> }) {
  const progress = modules.map((m) => ({ m, p: moduleProgress(m, selected) }))
  const done = progress.filter((x) => x.p.certified)
  if (selected.size === 0) return <>들었거나 들을 과목을 체크해 보세요. 모듈마다 인증 학점이 얼마나 찼는지 바로 보여 드려요.</>
  if (done.length > 0) {
    return (
      <>
        <b className="text-gnu-gold">{done.map((x) => x.m.code).join(', ')}</b> 모듈의 인증 학점을 채웠어요. 실제 인증 신청과 발급은 교육혁신처 안내를 따릅니다.
      </>
    )
  }
  const next = progress
    .filter((x) => x.p.earned > 0)
    .sort((a, b) => a.p.required - a.p.earned - (b.p.required - b.p.earned))[0]
  if (!next) return <>선택한 과목이 이 학과 모듈에 아직 반영되지 않았어요. 모듈 카드에서 과목을 골라 보세요.</>
  return (
    <>
      <b>{next.m.code}</b> 모듈 인증까지 <b className="text-gnu-blue">{next.p.required - next.p.earned}학점</b> 남았어요.
    </>
  )
}
