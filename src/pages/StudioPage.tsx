import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { BatchResults } from '../components/editor/BatchResults'
import { BatchUploader } from '../components/editor/BatchUploader'
import { PublishHistory } from '../components/editor/PublishHistory'
import { PublishPanel } from '../components/editor/PublishPanel'
import { PrintDocument } from '../components/print/PrintDocument'
import { DeptPreview } from '../components/studio/DeptPreview'
import { PrintSettings } from '../components/studio/PrintSettings'
import { SemesterStatsTable } from '../components/studio/SemesterStatsTable'
import { DEFAULT_SETTINGS, type StudioSettings } from '../components/studio/studioTypes'
import { useCurriculum } from '../data/curriculumContext'
import sampleCsv from '../data/sample-english.csv?raw'
import { ApiError, editorApi, type PublishLogEntry, type PublishRecord } from '../editor/editorApi'
import { useEditor } from '../editor/editorContext'
import { usePersistentState } from '../hooks/usePersistentState'
import { currentTitle } from '../utils/title'
import type { ColumnKey, ParseResult } from '../types/curriculum'
import {
  buildBatch,
  deleteRow,
  departmentToParsed,
  duplicateRow,
  hasChanges,
  newFileId,
  updateCell,
  type BatchDept,
  type BatchFile,
} from '../utils/batch'
import { parseCsvText, parseFile } from '../utils/excelParser'
import { downloadJson, toPublishedCurriculum } from '../utils/exportJson'
import { mergeDepartments } from '../utils/merge'

type PreviewMode = 'cards' | 'a4'

const BATCH_KEY = 'gnublox.editor.batch.v1'

/** 작업 중인 파일 목록은 새로고침해도 남도록 이 브라우저에 임시 저장한다 (공개 반영하면 비워진다) */
function useBatchFiles() {
  const [files, setFiles] = useState<BatchFile[]>(() => {
    try {
      const v = JSON.parse(localStorage.getItem(BATCH_KEY) ?? '[]') as BatchFile[]
      return Array.isArray(v) ? v : []
    } catch {
      return []
    }
  })
  const [saveFailed, setSaveFailed] = useState(false)
  const update = useCallback((fn: (fs: BatchFile[]) => BatchFile[]) => {
    setFiles((prev) => {
      const next = fn(prev)
      try {
        if (next.length) localStorage.setItem(BATCH_KEY, JSON.stringify(next))
        else localStorage.removeItem(BATCH_KEY)
        setSaveFailed(false)
      } catch {
        setSaveFailed(true)
      }
      return next
    })
  }, [])
  return [files, update, saveFailed] as const
}

export default function StudioPage() {
  const { token, logout, openLogin } = useEditor()
  const { data: published, reload } = useCurriculum()
  const [params, setParams] = useSearchParams()
  const [files, setFiles, saveFailed] = useBatchFiles()
  const [loading, setLoading] = useState(false)
  const [uploadErrors, setUploadErrors] = useState<string[]>([])
  const [expanded, setExpanded] = useState<string | null>(null)
  /** 사용자가 직접 켜고 끈 공개 선택 (없으면 기본값: 오류 없고 바뀐 내용이 있으면 선택) */
  const [pickOverride, setPickOverride] = useState<Record<string, boolean>>({})
  const [previewMode, setPreviewMode] = useState<PreviewMode>('cards')
  const [stored, setSettings] = usePersistentState<StudioSettings>('gnublox.studio.settings', DEFAULT_SETTINGS)
  // 이 브라우저에 예전 기본 제목이 저장되어 있어도 새 제목으로 공개한다
  const settings = useMemo(() => ({ ...stored, title: currentTitle(stored.title) }), [stored])
  const patch = (p: Partial<StudioSettings>) => setSettings((s) => ({ ...s, ...p }))
  const [busy, setBusy] = useState(false)
  const [publishMsg, setPublishMsg] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null)
  const [history, setHistory] = useState<PublishLogEntry[] | null>(null)
  const [historyError, setHistoryError] = useState('')

  const publishedDepts = useMemo(() => published.colleges.flatMap((c) => c.departments), [published])

  const batch = useMemo(
    () => buildBatch(files, published, { bottleneckCourseCount: settings.bottleneckCourseCount, bottleneckCredits: settings.bottleneckCredits }),
    [files, published, settings.bottleneckCourseCount, settings.bottleneckCredits],
  )
  const picked = useCallback((d: BatchDept) => pickOverride[d.key] ?? hasChanges(d), [pickOverride])
  const selected = batch.depts.filter((d) => d.errors === 0 && picked(d))

  /* 공개본 + 선택한 학과 = 공개 후 모습 (A4 미리보기·인쇄) */
  const merged = mergeDepartments(
    published,
    selected.map((d) => d.dept),
    { academicYear: settings.academicYear, title: settings.title, publisher: settings.publisher },
  )
  const mergedDepts = merged.colleges.flatMap((c) => c.departments)
  const printDepts = settings.scope === 'all' ? mergedDepts : mergedDepts.filter((d) => settings.selectedDeptIds.includes(d.id))
  const printMeta = { academicYear: settings.academicYear, title: settings.title, publisher: settings.publisher }

  const authError = useCallback(
    (e: unknown) => {
      if (e instanceof ApiError && e.status === 401) {
        logout()
        openLogin()
      }
      return e instanceof Error ? e.message : String(e)
    },
    [logout, openLogin],
  )

  const loadHistory = useCallback(async () => {
    if (!token) return
    setHistoryError('')
    try {
      setHistory((await editorApi.history(token)).entries)
    } catch (e) {
      setHistoryError(authError(e))
    }
  }, [token, authError])

  useEffect(() => {
    let alive = true
    if (token)
      editorApi
        .history(token)
        .then((r) => alive && setHistory(r.entries))
        .catch((e) => alive && setHistoryError(authError(e)))
    return () => {
      alive = false
    }
  }, [token, authError])

  /* 파일 추가 */
  const addParsed = (name: string, parsed: ParseResult, origin: BatchFile['origin']) =>
    setFiles((fs) => [...fs, { id: newFileId(), name, origin, parsed, addedAt: new Date().toISOString() }])

  const onFiles = async (list: File[]) => {
    setLoading(true)
    const errors: string[] = []
    const added: BatchFile[] = []
    for (const file of list) {
      try {
        const parsed = await parseFile(file)
        added.push({ id: newFileId(), name: file.name, origin: 'upload', parsed, addedAt: new Date().toISOString() })
      } catch (e) {
        errors.push(`${file.name}: ${e instanceof Error ? e.message : String(e)}`)
      }
    }
    setFiles((fs) => [...fs, ...added])
    setUploadErrors(errors)
    setLoading(false)
  }

  const loadPublished = useCallback(
    (deptId: string) => {
      const dept = publishedDepts.find((d) => d.id === deptId)
      if (!dept) return
      const key = `공개본: ${dept.college} ${dept.name}`
      setFiles((fs) => (fs.some((f) => f.origin === 'published' && f.name === key) ? fs : [...fs, { id: newFileId(), name: key, origin: 'published', parsed: departmentToParsed(dept), addedAt: new Date().toISOString() }]))
    },
    [publishedDepts, setFiles],
  )

  // 학과 화면의 '이 학과 수정하기'로 들어오면 그 학과 공개본을 바로 불러온다
  const deptParam = params.get('dept')
  useEffect(() => {
    if (!deptParam || !publishedDepts.some((d) => d.id === deptParam)) return
    loadPublished(deptParam)
    setParams({}, { replace: true })
  }, [deptParam, publishedDepts, loadPublished, setParams])

  /* 행 편집 */
  const editFile = (fileId: string, fn: (p: ParseResult) => ParseResult) =>
    setFiles((fs) => fs.map((f) => (f.id === fileId ? { ...f, parsed: fn(f.parsed) } : f)))

  const removeFile = (fileId: string) => {
    setFiles((fs) => fs.filter((f) => f.id !== fileId))
    if (expanded?.startsWith(`${fileId}:`)) setExpanded(null)
  }

  /* 공개 반영 */
  const publish = async (record: PublishRecord): Promise<boolean> => {
    if (!token || selected.length === 0) return false
    setBusy(true)
    setPublishMsg(null)
    try {
      const clean = toPublishedCurriculum({ meta: published.meta, colleges: [{ name: '', departments: selected.map((d) => d.dept) }] }, settings)
      await editorApi.publish(token, clean.colleges[0].departments, printMeta, record)
      const done = new Set(selected.map((d) => d.key))
      // 모든 학과가 반영된 파일은 목록에서 뺀다
      setFiles((fs) => fs.filter((f) => !batch.files.find((r) => r.file.id === f.id)?.deptKeys.every((k) => done.has(k))))
      setPickOverride({})
      setExpanded(null)
      setPublishMsg({ tone: 'ok', text: `${done.size}개 학과를 공개 화면에 반영했습니다. 학생 화면에는 15초 안에 보입니다.` })
      await Promise.all([reload(), loadHistory()])
      return true
    } catch (e) {
      setPublishMsg({ tone: 'error', text: authError(e) })
      return false
    } finally {
      setBusy(false)
    }
  }

  const tab = (active: boolean) =>
    `rounded px-3 py-1 text-sm font-semibold ${active ? 'bg-gnu-blue text-white' : 'border border-ui-line hover:bg-ui-hover'}`
  const previewDepts = selected.map((d) => d.dept)
  const previewIssues = selected.flatMap((d) => d.issues)

  return (
    <>
      <main className="no-print mx-auto max-w-7xl px-4 py-8">
        <div className="flex flex-wrap items-end gap-2">
          <h1 className="text-2xl font-extrabold">GNUBLOX 입력 · 교육혁신처</h1>
          <p className="pb-1 text-sm text-ui-ink-muted">신청서식 일괄 업로드 → 학과별 검증·바로 수정 → 미리보기 → 한 번에 공개 반영</p>
          <Link
            to="/"
            className="ml-auto inline-flex items-center gap-1 rounded-lg border border-ui-line px-3 py-1.5 text-sm font-semibold text-ui-ink hover:border-gnu-blue hover:text-gnu-blue"
            title="학생용 가이드 화면으로 이동합니다. 입력자모드와 작업 중인 파일은 그대로 남습니다."
          >
            <span aria-hidden>←</span> 가이드 화면으로
          </Link>
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div className="min-w-0 space-y-6">
            <BatchUploader
              onFiles={onFiles}
              onSample={() => addParsed('샘플: 영어영문학부 영어전공.csv', parseCsvText(sampleCsv), 'upload')}
              onLoadPublished={(d) => loadPublished(d.id)}
              publishedDepts={publishedDepts}
              loading={loading}
              errors={saveFailed ? [...uploadErrors, '작업 목록이 커서 브라우저에 임시 저장하지 못했습니다. 새로고침하면 다시 올려야 합니다.'] : uploadErrors}
            />

            {files.length > 0 && (
              <>
                <BatchResults
                  batch={batch}
                  picked={picked}
                  onPick={(d, on) => setPickOverride((p) => ({ ...p, [d.key]: on }))}
                  onPickAll={(on) => setPickOverride(Object.fromEntries(batch.depts.filter((d) => d.errors === 0).map((d) => [d.key, on])))}
                  expanded={expanded}
                  onExpand={setExpanded}
                  onRemoveFile={removeFile}
                  onCell={(fileId, row, col: ColumnKey, v) => editFile(fileId, (p) => updateCell(p, row, col, v))}
                  onDeleteRow={(fileId, row) => editFile(fileId, (p) => deleteRow(p, row))}
                  onDuplicateRow={(fileId, row) => editFile(fileId, (p) => duplicateRow(p, row))}
                />

                <section className="space-y-4" aria-labelledby="preview-title">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 id="preview-title" className="mr-auto text-lg font-bold">
                      ③ 미리보기 <span className="text-sm font-normal text-ui-ink-muted">공개할 학과 {selected.length}곳</span>
                    </h2>
                    <button type="button" className={tab(previewMode === 'cards')} onClick={() => setPreviewMode('cards')}>
                      모듈 카드
                    </button>
                    <button type="button" className={tab(previewMode === 'a4')} onClick={() => setPreviewMode('a4')}>
                      A4 가이드 (공개 후 모습)
                    </button>
                  </div>
                  {selected.length === 0 && previewMode === 'cards' ? (
                    <p className="rounded-xl border border-ui-line bg-ui-surface p-6 text-center text-sm text-ui-ink-muted">②에서 공개할 학과를 고르면 여기에 보입니다.</p>
                  ) : previewMode === 'cards' ? (
                    <>
                      <SemesterStatsTable
                        stats={selected.flatMap((d) => (d.stats ? [d.stats] : []))}
                        courseLimit={settings.bottleneckCourseCount}
                        creditLimit={settings.bottleneckCredits}
                      />
                      <DeptPreview departments={previewDepts} issues={previewIssues} showDiagnostics={settings.showDiagnostics} />
                    </>
                  ) : (
                    <div className="overflow-x-auto rounded-xl bg-slate-200 py-6 dark:bg-slate-800">
                      <PrintDocument meta={printMeta} colleges={merged.colleges} departments={printDepts} scope={settings.scope} preview />
                    </div>
                  )}
                </section>

                <PublishPanel selected={selected} meta={printMeta} busy={busy} message={publishMsg} onPublish={publish} />
              </>
            )}
            {files.length === 0 && publishMsg && (
              <p role="status" className="rounded-lg bg-gnu-teal/10 px-3 py-2 text-sm font-semibold text-gnu-teal">
                {publishMsg.text}
              </p>
            )}

            <PublishHistory entries={history} error={historyError} onRefresh={loadHistory} />
          </div>

          <PrintSettings
            settings={settings}
            onChange={patch}
            colleges={merged.colleges}
            hasData
            onExportJson={() => downloadJson(toPublishedCurriculum(merged, settings))}
            onPrint={() => window.print()}
            printReady={printDepts.length > 0}
          />
        </div>
      </main>
      {printDepts.length > 0 && <PrintDocument meta={printMeta} colleges={merged.colleges} departments={printDepts} scope={settings.scope} />}
    </>
  )
}
