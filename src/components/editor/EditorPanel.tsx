import { useCallback, useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useCurriculum } from '../../data/curriculumContext'
import { ApiError, editorApi, type DraftRecord } from '../../editor/editorApi'
import { useEditor } from '../../editor/editorContext'
import type { BuildResult, Department } from '../../types/curriculum'
import { describeDiff, diffDepartment } from '../../utils/deptDiff'
import { downloadDepartmentsXlsx } from '../../utils/exportXlsx'
import { toPublishedCurriculum } from '../../utils/exportJson'
import { findDepartment } from '../../utils/viewer'
import type { StudioSettings } from '../studio/studioTypes'
import { CodeManager } from './CodeManager'

interface Props {
  result: BuildResult | null
  sourceName?: string
  settings: StudioSettings
}

const box = 'rounded-xl border border-ui-line bg-ui-surface p-4'
const btn = 'rounded-lg px-3 py-1.5 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-40'
const primary = `${btn} bg-gnu-blue text-white hover:brightness-110`
const outline = `${btn} border border-ui-line hover:bg-ui-hover`
const time = (iso: string) => new Date(iso).toLocaleString('ko-KR', { dateStyle: 'medium', timeStyle: 'short' })

function Notice({ tone, children }: { tone: 'ok' | 'error'; children: string }) {
  return (
    <p
      role={tone === 'error' ? 'alert' : 'status'}
      className={`mt-3 rounded-lg px-3 py-2 text-sm font-semibold ${
        tone === 'ok' ? 'bg-gnu-teal/10 text-gnu-teal' : 'bg-red-500/10 text-red-600 dark:text-red-400'
      }`}
    >
      {children}
    </p>
  )
}

/**
 * 입력자모드 패널: ① 현재 공개본 엑셀 받기 ② 편성표 올려 검토 요청(초안 저장) ③ 초안 검토·공개 반영(본부)
 * 모든 쓰기는 서버가 입력코드 권한을 다시 확인한다.
 */
export function EditorPanel({ result, sourceName, settings }: Props) {
  const { session, token, canEdit, logout, openLogin } = useEditor()
  const { data: published, reload } = useCurriculum()
  const [params] = useSearchParams()
  const isAdmin = session?.role === 'admin'

  const [drafts, setDrafts] = useState<DraftRecord[]>([])
  const [loadingDrafts, setLoadingDrafts] = useState(true)
  const [msg, setMsg] = useState<{ where: 'submit' | 'drafts'; tone: 'ok' | 'error'; text: string } | null>(null)

  const onError = useCallback(
    (where: 'submit' | 'drafts', e: unknown) => {
      if (e instanceof ApiError && e.status === 401) {
        logout()
        openLogin()
      }
      setMsg({ where, tone: 'error', text: e instanceof Error ? e.message : String(e) })
    },
    [logout, openLogin],
  )

  const refresh = useCallback(async () => {
    if (!token) return
    setLoadingDrafts(true)
    try {
      setDrafts((await editorApi.drafts(token)).drafts)
    } catch (e) {
      onError('drafts', e)
    } finally {
      setLoadingDrafts(false)
    }
  }, [token, onError])

  useEffect(() => {
    let alive = true
    if (token)
      editorApi
        .drafts(token)
        .then((r) => alive && setDrafts(r.drafts))
        .catch((e) => alive && onError('drafts', e))
        .finally(() => alive && setLoadingDrafts(false))
    return () => {
      alive = false
    }
  }, [token, onError])

  /* ① 공개본 엑셀 받기 */
  const myDepts = useMemo(
    () => published.colleges.flatMap((c) => c.departments).filter((d) => canEdit(d.id)),
    [published, canEdit],
  )
  const [downloadId, setDownloadId] = useState(() => params.get('dept') ?? '')
  const pickedDownload = myDepts.find((d) => d.id === downloadId) ?? myDepts[0]

  /* ② 검토 요청 */
  const uploaded = useMemo(() => {
    if (!result) return []
    const clean = toPublishedCurriculum(result.data, settings)
    return clean.colleges.flatMap((c) => c.departments).map((d) => {
      const issues = result.issues.filter((i) => i.college === d.college && i.department === d.name)
      return {
        dept: d,
        editable: canEdit(d.id),
        errors: issues.filter((i) => i.severity === 'error').length,
        warnings: issues.filter((i) => i.severity === 'warning').length,
      }
    })
  }, [result, settings, canEdit])
  const [unchecked, setUnchecked] = useState<Set<string>>(new Set())
  const submittable = uploaded.filter((u) => u.editable && u.errors === 0 && !unchecked.has(u.dept.id))
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async () => {
    if (!token || submittable.length === 0) return
    setBusy(true)
    setMsg(null)
    try {
      const res = await editorApi.saveDrafts(token, {
        departments: submittable.map((u) => u.dept),
        note,
        sourceName,
        warnings: submittable.reduce((s, u) => s + u.warnings, 0),
      })
      setMsg({
        where: 'submit',
        tone: 'ok',
        text: isAdmin
          ? `${res.saved.length}개 학과를 초안으로 저장했습니다. 아래에서 공개 반영할 수 있습니다.`
          : `${res.saved.length}개 학과의 검토를 요청했습니다. 교육혁신처가 승인하면 공개 화면에 반영됩니다.`,
      })
      setNote('')
      await refresh()
    } catch (e) {
      onError('submit', e)
    } finally {
      setBusy(false)
    }
  }

  /* ③ 초안 검토·공개 */
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [confirming, setConfirming] = useState<string | null>(null)
  const toggle = (id: string) =>
    setSelected((s) => {
      const n = new Set(s)
      if (n.has(id)) n.delete(id)
      else n.add(id)
      return n
    })

  const publish = async () => {
    if (!token) return
    setBusy(true)
    setMsg(null)
    try {
      const ids = [...selected]
      await editorApi.publish(token, ids, { academicYear: settings.academicYear, title: settings.title, publisher: settings.publisher })
      setMsg({ where: 'drafts', tone: 'ok', text: `${ids.length}개 학과를 공개 화면에 반영했습니다.` })
      setSelected(new Set())
      setConfirming(null)
      await Promise.all([refresh(), reload()])
    } catch (e) {
      onError('drafts', e)
    } finally {
      setBusy(false)
    }
  }

  const remove = async (d: Department) => {
    if (!token) return
    setBusy(true)
    setMsg(null)
    try {
      await editorApi.deleteDraft(token, d.id)
      setMsg({ where: 'drafts', tone: 'ok', text: `${d.name} 초안을 삭제했습니다.` })
      setConfirming(null)
      setSelected((s) => {
        const n = new Set(s)
        n.delete(d.id)
        return n
      })
      await refresh()
    } catch (e) {
      onError('drafts', e)
    } finally {
      setBusy(false)
    }
  }

  if (!session) return null

  return (
    <section aria-label="입력자모드" className="space-y-4">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h2 className="text-lg font-bold">입력자모드</h2>
        <p className="text-sm text-ui-ink-muted">
          {isAdmin
            ? '본부 코드: 모든 학과의 초안을 저장하고, 검토한 초안을 공개 화면에 반영할 수 있습니다.'
            : `학과 코드: ${myDepts.map((d) => d.name).join(', ') || '담당 학과'}의 편성표를 올려 검토를 요청할 수 있습니다.`}
        </p>
      </div>

      <ol className="grid gap-4 lg:grid-cols-2">
        <li className={box}>
          <h3 className="font-bold">① 현재 공개본 받기</h3>
          <p className="mt-1 text-sm text-ui-ink-muted">
            공개 중인 내용을 표준 양식 엑셀로 받아 고친 뒤, 아래 ②에서 다시 올리면 됩니다.
          </p>
          {myDepts.length > 0 ? (
            <div className="mt-3 flex flex-wrap gap-2">
              <select
                aria-label="받을 학과"
                value={pickedDownload?.id ?? ''}
                onChange={(e) => setDownloadId(e.target.value)}
                className="min-w-0 flex-1 rounded-lg border border-ui-line bg-ui-bg px-2 py-1.5 text-sm"
              >
                {myDepts.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.college} · {d.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                className={outline}
                onClick={() => pickedDownload && downloadDepartmentsXlsx([pickedDownload], `GNUBLOX_${pickedDownload.name.replace(/\s+/g, '_')}_공개본.xlsx`)}
              >
                엑셀 받기
              </button>
              {isAdmin && myDepts.length > 1 && (
                <button type="button" className={outline} onClick={() => downloadDepartmentsXlsx(myDepts, 'GNUBLOX_전체_공개본.xlsx')}>
                  전체 받기
                </button>
              )}
            </div>
          ) : (
            <p className="mt-3 text-sm text-ui-ink-muted">아직 공개된 담당 학과가 없습니다. 표준 양식으로 새로 작성해 올리세요.</p>
          )}
        </li>

        <li className={box}>
          <h3 className="font-bold">② {isAdmin ? '초안으로 저장' : '검토 요청'}</h3>
          {!result ? (
            <p className="mt-1 text-sm text-ui-ink-muted">아래에서 편성표를 올리면 진단 결과와 함께 제출할 학과가 여기에 나옵니다.</p>
          ) : (
            <>
              <ul className="mt-2 divide-y divide-ui-line text-sm">
                {uploaded.map((u) => {
                  const reason = !u.editable ? '이 코드로는 제출할 수 없는 학과' : u.errors ? `오류 ${u.errors}건을 먼저 고쳐 주세요` : ''
                  return (
                    <li key={u.dept.id} className="flex items-center gap-2 py-1.5">
                      <input
                        type="checkbox"
                        aria-label={`${u.dept.name} 제출`}
                        disabled={!!reason}
                        checked={!reason && !unchecked.has(u.dept.id)}
                        onChange={() =>
                          setUnchecked((s) => {
                            const n = new Set(s)
                            if (n.has(u.dept.id)) n.delete(u.dept.id)
                            else n.add(u.dept.id)
                            return n
                          })
                        }
                        className="h-4 w-4 accent-[var(--gnu-blue)]"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="font-semibold">{u.dept.name}</span>
                        <span className="ml-1 text-xs text-ui-ink-muted">{u.dept.college}</span>
                        <span className="block text-xs text-ui-ink-muted">
                          {reason || describeDiff(diffDepartment(findDepartment(published.colleges, u.dept.id), u.dept))}
                          {!reason && u.warnings > 0 && ` · 경고 ${u.warnings}건`}
                        </span>
                      </span>
                    </li>
                  )
                })}
              </ul>
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={2}
                maxLength={1000}
                placeholder="바꾼 내용 메모 (예: 취업B 교과목 교체, 학점 수정)"
                className="mt-2 w-full rounded-lg border border-ui-line bg-ui-bg px-2.5 py-1.5 text-sm"
              />
              <button type="button" className={`${primary} mt-2`} disabled={busy || submittable.length === 0} onClick={submit}>
                {isAdmin ? `${submittable.length}개 학과 초안 저장` : `${submittable.length}개 학과 검토 요청`}
              </button>
            </>
          )}
          {msg?.where === 'submit' && <Notice tone={msg.tone}>{msg.text}</Notice>}
        </li>
      </ol>

      <div className={box}>
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="mr-auto font-bold">
            ③ 검토 대기 초안 <span className="text-sm font-normal text-ui-ink-muted">{drafts.length}건</span>
          </h3>
          <button type="button" className={outline} onClick={refresh} disabled={loadingDrafts}>
            새로고침
          </button>
          {isAdmin &&
            (confirming === 'publish' ? (
              <span className="flex items-center gap-2 text-sm">
                <b>{selected.size}개 학과를 공개 화면에 반영할까요?</b>
                <button type="button" className={primary} disabled={busy} onClick={publish}>
                  공개 반영
                </button>
                <button type="button" className={outline} onClick={() => setConfirming(null)}>
                  취소
                </button>
              </span>
            ) : (
              <button type="button" className={primary} disabled={selected.size === 0 || busy} onClick={() => setConfirming('publish')}>
                선택 학과 공개 반영
              </button>
            ))}
        </div>
        {isAdmin && (
          <p className="mt-1 text-xs text-ui-ink-muted">
            공개 반영 시 학년도·제목·발행처는 오른쪽 출력 설정 값({settings.academicYear} · {settings.title})으로 함께 바뀝니다. 반영 직전 공개본은 이력으로 보관됩니다.
          </p>
        )}
        {loadingDrafts ? (
          <p className="mt-3 text-sm text-ui-ink-muted">불러오는 중…</p>
        ) : drafts.length === 0 ? (
          <p className="mt-3 text-sm text-ui-ink-muted">검토를 기다리는 초안이 없습니다.</p>
        ) : (
          <ul className="mt-3 divide-y divide-ui-line">
            {drafts.map((r) => {
              const d = r.department
              const diff = describeDiff(diffDepartment(findDepartment(published.colleges, d.id), d))
              return (
                <li key={d.id} className="flex flex-wrap items-start gap-3 py-2.5 text-sm">
                  {isAdmin && (
                    <input
                      type="checkbox"
                      aria-label={`${d.name} 공개 선택`}
                      checked={selected.has(d.id)}
                      onChange={() => toggle(d.id)}
                      className="mt-1 h-4 w-4 accent-[var(--gnu-blue)]"
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <div>
                      <b>{d.name}</b> <span className="text-xs text-ui-ink-muted">{d.college}</span>
                    </div>
                    <div className="text-xs text-ui-ink-muted">
                      {r.submittedBy} · {time(r.submittedAt)}
                      {r.sourceName && ` · ${r.sourceName}`}
                      {r.warnings ? ` · 경고 ${r.warnings}건` : ''}
                    </div>
                    <div className="mt-0.5 text-[13px]">{diff}</div>
                    {r.note && <div className="mt-0.5 text-[13px] text-ui-ink-muted">메모: {r.note}</div>}
                  </div>
                  {confirming === d.id ? (
                    <span className="flex items-center gap-1.5">
                      <button type="button" className={`${btn} bg-red-600 text-white`} disabled={busy} onClick={() => remove(d)}>
                        삭제
                      </button>
                      <button type="button" className={outline} onClick={() => setConfirming(null)}>
                        취소
                      </button>
                    </span>
                  ) : (
                    <button type="button" className={outline} onClick={() => setConfirming(d.id)}>
                      {isAdmin ? '반려(삭제)' : '요청 취소'}
                    </button>
                  )}
                </li>
              )
            })}
          </ul>
        )}
        {msg?.where === 'drafts' && <Notice tone={msg.tone}>{msg.text}</Notice>}
      </div>

      {isAdmin && <CodeManager />}
    </section>
  )
}
