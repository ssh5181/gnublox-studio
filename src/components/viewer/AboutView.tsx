import { CAREER_TRACKS, FAQ, FLEX_PROGRAMS, GUIDEBOOK_EN_SUBTITLE, INTRO } from '../../content/guidebook'
import { CareerTag } from '../common/CareerTag'
import { CAREER_COLOR } from '../common/careerColors'
import { GNULogo } from '../common/GNULogo'

/** GNUBLOX 소개·FAQ (인쇄 가이드북과 같은 문안: src/content/guidebook.ts) */
export function AboutView() {
  return (
    <div className="min-w-0 space-y-8">
      <section className="flex flex-wrap items-center gap-5 rounded-2xl border border-ui-line bg-ui-surface p-6">
        <GNULogo variant="emblem-c" className="h-16 w-16" />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold tracking-wide text-gnu-blue">{GUIDEBOOK_EN_SUBTITLE}</p>
          <h1 className="mt-1 text-2xl font-extrabold">GNUBLOX란?</h1>
          <p className="mt-2 text-sm leading-relaxed">{INTRO.lead}</p>
        </div>
      </section>

      <section>
        <h2 className="text-lg font-bold">핵심 개념</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          {INTRO.points.map((p, i) => (
            <div key={p.title} className="rounded-xl border border-ui-line bg-ui-surface p-4">
              <div className="grid h-8 w-8 place-items-center rounded-lg bg-gnu-blue text-sm font-extrabold text-white">{i + 1}</div>
              <h3 className="mt-2 font-bold">{p.title}</h3>
              <p className="mt-1 text-sm leading-relaxed">{p.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2 className="text-lg font-bold">진로 맞춤형 모듈 구성</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          {CAREER_TRACKS.map((t) => (
            <div key={t.career} className="rounded-xl border border-ui-line bg-ui-surface p-4" style={{ borderTop: `4px solid ${CAREER_COLOR[t.career]}` }}>
              <CareerTag career={t.career} />
              <h3 className="mt-2 font-bold">{t.title}</h3>
              <p className="mt-1 text-sm leading-relaxed">{t.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2 className="text-lg font-bold">유연학사제도 연계</h2>
        <ul className="mt-3 grid gap-3 sm:grid-cols-2">
          {FLEX_PROGRAMS.map((f) => (
            <li key={f.name} className="rounded-xl border border-ui-line bg-ui-surface p-4">
              <h3 className="font-bold text-gnu-blue">{f.name}</h3>
              <p className="mt-1 text-sm leading-relaxed">{f.body}</p>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="text-lg font-bold">자주 묻는 질문</h2>
        <div className="mt-3 divide-y divide-ui-line rounded-xl border border-ui-line bg-ui-surface">
          {FAQ.map((f, i) => (
            <details key={f.q} open={i === 0} className="group p-4">
              <summary className="flex cursor-pointer list-none items-start gap-2 font-semibold">
                <span className="text-gnu-blue">Q.</span>
                <span className="flex-1">{f.q}</span>
                <span className="text-xs text-ui-ink-muted transition group-open:rotate-180">▼</span>
              </summary>
              <p className="mt-2 pl-6 text-sm leading-relaxed">{f.a}</p>
            </details>
          ))}
        </div>
      </section>
    </div>
  )
}
