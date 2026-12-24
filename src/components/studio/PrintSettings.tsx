import type { College } from '../../types/curriculum'
import type { StudioSettings } from './studioTypes'

interface Props {
  settings: StudioSettings
  onChange: (patch: Partial<StudioSettings>) => void
  colleges: College[]
  hasData: boolean
  onExportJson: () => void
  onPrint: () => void
  printReady: boolean
}

const field = 'mt-1 w-full rounded border border-ui-line bg-ui-surface px-2 py-1.5 text-sm focus:border-gnu-blue focus:outline-none'

export function PrintSettings({ settings, onChange, colleges, hasData, onExportJson, onPrint, printReady }: Props) {
  const allIds = colleges.flatMap((c) => c.departments.map((d) => d.id))
  const selected = new Set(settings.selectedDeptIds)
  const toggle = (id: string) =>
    onChange({ selectedDeptIds: selected.has(id) ? settings.selectedDeptIds.filter((x) => x !== id) : [...settings.selectedDeptIds, id] })

  return (
    <aside className="space-y-5 rounded-xl border border-ui-line bg-ui-surface p-4 text-sm lg:sticky lg:top-20">
      <section>
        <h2 className="font-bold">출력 설정</h2>
        <label className="mt-3 block text-xs font-semibold text-ui-ink-muted">
          적용 학년도
          <input className={field} value={settings.academicYear} onChange={(e) => onChange({ academicYear: e.target.value })} />
        </label>
        <label className="mt-2 block text-xs font-semibold text-ui-ink-muted">
          가이드북 제목
          <input className={field} value={settings.title} onChange={(e) => onChange({ title: e.target.value })} />
        </label>
        <label className="mt-2 block text-xs font-semibold text-ui-ink-muted">
          발행처
          <input className={field} value={settings.publisher} onChange={(e) => onChange({ publisher: e.target.value })} />
        </label>
      </section>

      <section>
        <h3 className="text-xs font-semibold text-ui-ink-muted">출력 범위</h3>
        <div className="mt-1 space-y-1">
          <label className="flex items-start gap-2">
            <input type="radio" name="scope" checked={settings.scope === 'all'} onChange={() => onChange({ scope: 'all' })} className="mt-1" />
            <span>전체 합본 <span className="text-xs text-ui-ink-muted">(표지·안내·목차·단과대 간지 포함)</span></span>
          </label>
          <label className="flex items-start gap-2">
            <input type="radio" name="scope" checked={settings.scope === 'selected'} onChange={() => onChange({ scope: 'selected' })} className="mt-1" />
            <span>선택 학과만 출력</span>
          </label>
        </div>
        {settings.scope === 'selected' && (
          <div className="mt-2 max-h-48 overflow-auto rounded border border-ui-line p-2">
            {!hasData && <p className="text-xs text-ui-ink-muted">데이터를 먼저 불러오세요.</p>}
            {hasData && (
              <div className="mb-1 flex gap-2 text-xs">
                <button type="button" className="text-gnu-blue underline" onClick={() => onChange({ selectedDeptIds: allIds })}>모두 선택</button>
                <button type="button" className="text-gnu-blue underline" onClick={() => onChange({ selectedDeptIds: [] })}>모두 해제</button>
              </div>
            )}
            {colleges.map((c) => (
              <div key={c.name} className="mt-1">
                <div className="text-xs font-bold text-ui-ink-muted">{c.name}</div>
                {c.departments.map((d) => (
                  <label key={d.id} className="flex items-center gap-2 py-0.5">
                    <input type="checkbox" checked={selected.has(d.id)} onChange={() => toggle(d.id)} />
                    <span className="truncate">{d.name}</span>
                  </label>
                ))}
              </div>
            ))}
          </div>
        )}
      </section>

      <section>
        <h3 className="text-xs font-semibold text-ui-ink-muted">진단</h3>
        <label className="mt-1 flex items-center gap-2">
          <input type="checkbox" checked={settings.showDiagnostics} onChange={(e) => onChange({ showDiagnostics: e.target.checked })} />
          <span>진단 오버레이 <span className="text-xs text-ui-ink-muted">(화면에서만, 인쇄 시 숨김)</span></span>
        </label>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <label className="block text-xs text-ui-ink-muted">
            병목 과목 수 (전선)
            <input type="number" min={1} className={field} value={settings.bottleneckCourseCount}
              onChange={(e) => onChange({ bottleneckCourseCount: Math.max(1, Number(e.target.value) || 1) })} />
          </label>
          <label className="block text-xs text-ui-ink-muted">
            병목 학점
            <input type="number" min={1} className={field} value={settings.bottleneckCredits}
              onChange={(e) => onChange({ bottleneckCredits: Math.max(1, Number(e.target.value) || 1) })} />
          </label>
        </div>
        <p className="mt-1 text-xs text-ui-ink-muted">전필은 학점으로만, 전선은 과목 수나 학점으로 판단합니다. 넘어도 개설·공개는 할 수 있습니다.</p>
      </section>

      <section className="space-y-2">
        <button
          type="button"
          onClick={onPrint}
          disabled={!hasData || !printReady}
          title={printReady ? '브라우저 인쇄 창에서 "PDF로 저장"을 고르세요' : '출력할 학과를 선택하세요'}
          className="w-full rounded bg-gnu-blue px-3 py-2 font-bold text-white hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
        >
          A4 PDF 인쇄 / 저장
        </button>
        <button
          type="button"
          onClick={onExportJson}
          disabled={!hasData}
          className="w-full rounded border border-gnu-blue px-3 py-2 font-bold text-gnu-blue hover:bg-ui-hover disabled:cursor-not-allowed disabled:opacity-40"
        >
          배포용 JSON 내보내기
        </button>
        <p className="text-xs text-ui-ink-muted">
          인쇄 창에서 대상을 "PDF로 저장", 용지 A4, 배율 100%, "배경 그래픽"을 켜세요.
        </p>
        <p className="text-xs text-ui-ink-muted">
          내보낸 published-curriculum.json을 src/data/에 교체해 배포하면 학생용 가이드북에 반영됩니다.
        </p>
      </section>
    </aside>
  )
}
