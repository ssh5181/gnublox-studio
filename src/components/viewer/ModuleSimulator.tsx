import type { Module } from '../../types/curriculum'
import { formatOpenTerm } from '../../utils/openTerm'
import { moduleProgress } from '../../utils/viewer'
import { CareerTag } from '../common/CareerTag'
import { CAREER_COLOR } from '../common/careerColors'
import { CATEGORY_COLOR } from '../common/categoryColors'
import type { CourseFocus } from './viewerTypes'

interface Props {
  modules: Module[]
  selected: ReadonlySet<string>
  onToggle: (key: string) => void
  focus: CourseFocus | null
  onFocus: (f: CourseFocus | null) => void
}

export function CertifiedBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-gnu-gold px-2.5 py-1 text-xs font-bold text-white shadow-sm">
      <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" aria-hidden>
        <path fill="currentColor" d="M8 1l1.9 1.4 2.3-.1.7 2.2 1.9 1.4-.8 2.1.8 2.1-1.9 1.4-.7 2.2-2.3-.1L8 15l-1.9-1.4-2.3.1-.7-2.2L1.2 10.1 2 8l-.8-2.1 1.9-1.4.7-2.2 2.3.1z" />
        <path fill="none" stroke="var(--gnu-gold)" strokeWidth="1.6" d="M5.2 8.2l1.9 1.9 3.7-3.9" />
      </svg>
      GNUBLOX 인증 충족
    </span>
  )
}

const when = (c: Module['courses'][number]) =>
  c.year === '전학년' ? '전학년' : `${c.year}-${c.semesters.length > 1 ? '1·2' : c.semesters[0] ?? 1}`

/** 모듈 상세 + 간편 이수 시뮬레이터: 과목을 체크하면 모듈별 진행 바가 채워진다 */
export function ModuleSimulator({ modules, selected, onToggle, focus, onFocus }: Props) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {modules.map((m) => {
        const p = moduleProgress(m, selected)
        const color = CAREER_COLOR[m.career]
        return (
          <article
            key={m.code}
            className={`flex flex-col rounded-xl border bg-ui-surface p-4 transition ${p.certified ? 'border-gnu-gold ring-1 ring-gnu-gold' : 'border-ui-line'}`}
          >
            <header className="flex flex-wrap items-start gap-2">
              <CareerTag career={m.career} className="mt-0.5" />
              <div className="min-w-0 flex-1">
                <h3 className="text-base font-extrabold leading-snug">
                  <span className="mr-1.5">{m.code}</span>
                  {m.name}
                </h3>
                <p className="mt-0.5 text-xs text-ui-ink-muted">
                  모듈 {m.kind} · 편성 {m.totalCredits}학점 · 인증 {m.minCredits}학점
                  {m.openTerm && ` · ${formatOpenTerm(m.openTerm)} 개설`}
                </p>
              </div>
              {p.certified && <CertifiedBadge />}
            </header>

            {m.description && <p className="mt-3 text-[13px] leading-relaxed">{m.description}</p>}
            {m.destination && (
              <p className="mt-2 text-[13px]">
                <span className="font-semibold text-ui-ink-muted">진출 분야 </span>
                {m.destination}
              </p>
            )}

            <div className="mt-3">
              <div className="flex items-baseline justify-between text-xs">
                <span className="font-semibold">이수 시뮬레이션</span>
                <span>
                  <b className="text-sm">{p.earned}</b> / {p.required}학점
                </span>
              </div>
              <div
                role="progressbar"
                aria-label={`${m.code} 인증 학점 진행`}
                aria-valuemin={0}
                aria-valuemax={p.required}
                aria-valuenow={Math.min(p.earned, p.required)}
                className="mt-1 h-2.5 overflow-hidden rounded-full bg-ui-line/60"
              >
                <div
                  className="h-full rounded-full transition-[width] duration-300"
                  style={{ width: `${p.ratio * 100}%`, backgroundColor: p.certified ? 'var(--gnu-gold)' : color }}
                />
              </div>
            </div>

            <ul className="mt-3 divide-y divide-ui-line border-t border-ui-line">
              {m.courses.map((c) => {
                const highlighted = focus?.key === c.key
                return (
                  <li
                    key={c.key}
                    onMouseEnter={() => !focus?.pinned && onFocus({ key: c.key, instance: `${m.code}|${c.key}|card`, course: c, module: m, pinned: false })}
                    onMouseLeave={() => !focus?.pinned && onFocus(null)}
                    className={`transition ${highlighted ? 'bg-gnu-gold/15' : ''}`}
                  >
                    <label className="flex cursor-pointer items-center gap-2.5 py-2 text-[13px]">
                      <input
                        type="checkbox"
                        checked={selected.has(c.key)}
                        onChange={() => onToggle(c.key)}
                        className="h-4 w-4 shrink-0 accent-[var(--gnu-gold)]"
                      />
                      <span className="w-10 shrink-0 text-xs tabular-nums text-ui-ink-muted">{when(c)}</span>
                      <span className="min-w-0 flex-1">
                        <span className="font-medium">{c.name}</span>
                        {c.isCoreInModule && <span className="ml-1 text-[11px] font-bold text-gnu-blue">모듈필수</span>}
                        {c.isNew && <span className="ml-1 rounded bg-gnu-gold px-1 text-[10px] font-bold text-white">신설</span>}
                        {c.sharedModuleCodes.length > 0 && (
                          <span className="ml-1 text-[11px] text-gnu-blue">↔ {c.sharedModuleCodes.join(', ')}</span>
                        )}
                      </span>
                      <span
                        className="shrink-0 rounded px-1.5 py-0.5 text-[11px] font-semibold"
                        style={{ boxShadow: `inset 3px 0 0 ${CATEGORY_COLOR[c.category]}` }}
                      >
                        {c.category}
                      </span>
                      <span className="w-9 shrink-0 text-right text-xs tabular-nums">{c.credits}학점</span>
                    </label>
                  </li>
                )
              })}
            </ul>
          </article>
        )
      })}
    </div>
  )
}
