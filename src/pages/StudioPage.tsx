import { useMemo, useState } from 'react'
import { EditorPanel } from '../components/editor/EditorPanel'
import { PrintDocument } from '../components/print/PrintDocument'
import { DeptPreview } from '../components/studio/DeptPreview'
import { FileUploader } from '../components/studio/FileUploader'
import { PrintSettings } from '../components/studio/PrintSettings'
import { SemesterStatsTable } from '../components/studio/SemesterStatsTable'
import { SummaryCards } from '../components/studio/SummaryCards'
import { ValidationPanel } from '../components/studio/ValidationPanel'
import { DEFAULT_SETTINGS, type StudioSettings } from '../components/studio/studioTypes'
import sampleCsv from '../data/sample-english.csv?raw'
import { usePersistentState } from '../hooks/usePersistentState'
import type { ParseResult } from '../types/curriculum'
import { parseCsvText, parseFile } from '../utils/excelParser'
import { downloadJson, toPublishedCurriculum } from '../utils/exportJson'
import { buildCurriculum } from '../utils/validator'

interface Source {
  label: string
  detail?: string
  parsed: ParseResult
}

type PreviewMode = 'cards' | 'a4'

export default function StudioPage() {
  const [source, setSource] = useState<Source | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [previewMode, setPreviewMode] = useState<PreviewMode>('cards')
  const [settings, setSettings] = usePersistentState<StudioSettings>('gnublox.studio.settings', DEFAULT_SETTINGS)
  const patch = (p: Partial<StudioSettings>) => setSettings((s) => ({ ...s, ...p }))

  const result = useMemo(
    () =>
      source
        ? buildCurriculum(source.parsed, {
            bottleneckCourseCount: settings.bottleneckCourseCount,
            bottleneckCredits: settings.bottleneckCredits,
          })
        : null,
    [source, settings.bottleneckCourseCount, settings.bottleneckCredits],
  )

  const colleges = result?.data.colleges ?? []
  const allDepts = colleges.flatMap((c) => c.departments)
  const shownDepts = settings.scope === 'all' ? allDepts : allDepts.filter((d) => settings.selectedDeptIds.includes(d.id))
  const shownStats = (result?.stats ?? []).filter((s) => shownDepts.some((d) => d.id === s.departmentId))

  const load = (parsed: ParseResult, label: string, detail?: string) => {
    setSource({ parsed, label, detail })
    // 새 데이터에 없는 학과 선택은 정리
    const ids = new Set(buildCurriculum(parsed).data.colleges.flatMap((c) => c.departments.map((d) => d.id)))
    setSettings((s) => ({ ...s, selectedDeptIds: s.selectedDeptIds.filter((id) => ids.has(id)) }))
  }

  const onFile = async (file: File) => {
    setError('')
    setLoading(true)
    try {
      const parsed = await parseFile(file)
      if (parsed.rows.length === 0 && parsed.missingColumns.length > 0) {
        throw new Error('헤더를 찾지 못했습니다. 표준 양식의 "모듈코드", "교과목명" 컬럼이 있는지 확인해 주세요.')
      }
      const detail = [parsed.sheetName && `시트: ${parsed.sheetName}`, parsed.encoding?.toUpperCase(), `${parsed.rows.length}행`]
        .filter(Boolean)
        .join(' · ')
      load(parsed, file.name, detail)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setLoading(false)
    }
  }

  const onSample = () => {
    const parsed = parseCsvText(sampleCsv)
    load(parsed, '샘플: 영어영문학부 영어전공', `${parsed.rows.length}행`)
  }

  const onExportJson = () => {
    if (!result) return
    downloadJson(toPublishedCurriculum(result.data, settings))
  }

  const printMeta = { academicYear: settings.academicYear, title: settings.title, publisher: settings.publisher }
  const tab = (active: boolean) =>
    `rounded px-3 py-1 text-sm font-semibold ${active ? 'bg-gnu-blue text-white' : 'border border-ui-line hover:bg-ui-hover'}`

  return (
    <>
      <main className="no-print mx-auto max-w-7xl px-4 py-8">
        <div className="flex flex-wrap items-end gap-2">
          <h1 className="text-2xl font-extrabold">GNUBLOX 입력</h1>
          <p className="pb-1 text-sm text-ui-ink-muted">편성표 올리기 → 진단·미리보기 → 검토 요청 → 본부 승인·공개</p>
        </div>

        <div className="mt-6">
          <EditorPanel result={result} sourceName={source?.label} settings={settings} />
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div className="min-w-0 space-y-6">
            <FileUploader onFile={onFile} onSample={onSample} loading={loading} sourceLabel={source?.label} sourceDetail={source?.detail} />
            {error && <p className="rounded border border-red-500/50 bg-red-500/10 p-3 text-sm font-semibold text-red-600 dark:text-red-400">{error}</p>}

            {result ? (
              <>
                <SummaryCards summary={result.summary} issues={result.issues} />
                <ValidationPanel issues={result.issues} />
                <SemesterStatsTable stats={shownStats} courseLimit={settings.bottleneckCourseCount} creditLimit={settings.bottleneckCredits} />
                <div className="flex items-center gap-2">
                  <h2 className="mr-auto text-lg font-bold">미리보기</h2>
                  <button type="button" className={tab(previewMode === 'cards')} onClick={() => setPreviewMode('cards')}>
                    모듈 카드
                  </button>
                  <button type="button" className={tab(previewMode === 'a4')} onClick={() => setPreviewMode('a4')}>
                    A4 인쇄 미리보기
                  </button>
                </div>
                {previewMode === 'cards' ? (
                  <DeptPreview departments={shownDepts} issues={result.issues} showDiagnostics={settings.showDiagnostics} />
                ) : (
                  <div className="overflow-x-auto rounded-xl bg-slate-200 py-6 dark:bg-slate-800">
                    <PrintDocument meta={printMeta} colleges={colleges} departments={shownDepts} scope={settings.scope} preview />
                  </div>
                )}
              </>
            ) : (
              <p className="rounded-xl border border-ui-line bg-ui-surface p-6 text-center text-sm text-ui-ink-muted">
                편성표를 올리거나 샘플 데이터로 시작하면 진단 결과와 미리보기가 여기에 표시됩니다.
              </p>
            )}
          </div>

          <PrintSettings
            settings={settings}
            onChange={patch}
            colleges={colleges}
            hasData={!!result}
            onExportJson={onExportJson}
            onPrint={() => window.print()}
            printReady={shownDepts.length > 0}
          />
        </div>
      </main>
      {result && <PrintDocument meta={printMeta} colleges={colleges} departments={shownDepts} scope={settings.scope} />}
    </>
  )
}
