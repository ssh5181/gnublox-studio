import { useEffect, useState } from 'react'
import { useCurriculum } from '../../data/curriculumContext'
import { ApiError, editorApi, type IssuedCodeView } from '../../editor/editorApi'
import { useEditor } from '../../editor/editorContext'
import { findDepartment } from '../../utils/viewer'

const btn = 'rounded-lg px-3 py-1.5 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-40'

/** ④ 학과 입력코드 관리 (본부 전용). 새 코드는 발급할 때 한 번만 보인다 */
export function CodeManager() {
  const { token, logout, openLogin } = useEditor()
  const { data } = useCurriculum()
  const depts = data.colleges.flatMap((c) => c.departments)
  const [codes, setCodes] = useState<IssuedCodeView[]>([])
  const [deptId, setDeptId] = useState(depts[0]?.id ?? '')
  const [label, setLabel] = useState('')
  const [issued, setIssued] = useState<{ code: string; label: string } | null>(null)
  const [confirming, setConfirming] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [copied, setCopied] = useState(false)

  const handle = (e: unknown) => {
    if (e instanceof ApiError && e.status === 401) {
      logout()
      openLogin()
    }
    setError(e instanceof Error ? e.message : String(e))
  }

  useEffect(() => {
    let alive = true
    if (token)
      editorApi
        .codes(token)
        .then((r) => alive && setCodes(r.codes))
        .catch((e) => alive && setError(e instanceof Error ? e.message : String(e)))
    return () => {
      alive = false
    }
  }, [token])

  const pickedDept = depts.find((d) => d.id === deptId)
  const issue = async () => {
    if (!token || !pickedDept) return
    setBusy(true)
    setError('')
    setCopied(false)
    try {
      const name = label.trim() || pickedDept.name
      const res = await editorApi.issueCode(token, name, [pickedDept.id])
      setIssued({ code: res.code, label: name })
      setCodes((c) => [...c, res.entry])
      setLabel('')
    } catch (e) {
      handle(e)
    } finally {
      setBusy(false)
    }
  }

  const revoke = async (id: string) => {
    if (!token) return
    setBusy(true)
    setError('')
    try {
      await editorApi.revokeCode(token, id)
      setCodes((c) => c.filter((x) => x.id !== id))
      setConfirming(null)
    } catch (e) {
      handle(e)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="rounded-xl border border-ui-line bg-ui-surface p-4">
      <h3 className="font-bold">④ 학과 입력코드 관리</h3>
      <p className="mt-1 text-sm text-ui-ink-muted">
        학과 담당자에게 줄 입력코드를 만듭니다. 코드는 만들 때 한 번만 보이니 바로 전달하세요. 잃어버리면 폐기하고 새로 만들면 됩니다.
      </p>

      <div className="mt-3 flex flex-wrap gap-2">
        <select
          aria-label="담당 학과"
          value={deptId}
          onChange={(e) => setDeptId(e.target.value)}
          className="min-w-0 flex-1 rounded-lg border border-ui-line bg-ui-bg px-2 py-1.5 text-sm"
        >
          {depts.map((d) => (
            <option key={d.id} value={d.id}>
              {d.college} · {d.name}
            </option>
          ))}
        </select>
        <input
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          maxLength={50}
          placeholder="받는 사람 (예: 영어영문학부 조교)"
          aria-label="받는 사람"
          className="min-w-0 flex-1 rounded-lg border border-ui-line bg-ui-bg px-2 py-1.5 text-sm"
        />
        <button type="button" className={`${btn} bg-gnu-blue text-white hover:brightness-110`} disabled={busy || !pickedDept} onClick={issue}>
          입력코드 만들기
        </button>
      </div>
      <p className="mt-1 text-xs text-ui-ink-muted">아직 공개되지 않은 새 학과의 코드는 본부가 먼저 초안을 공개한 뒤 만들 수 있습니다.</p>

      {issued && (
        <div role="status" className="mt-3 rounded-lg border-2 border-gnu-gold bg-gnu-gold/10 p-3">
          <div className="text-sm font-semibold">{issued.label} 입력코드 (지금만 보입니다)</div>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <code className="rounded bg-ui-surface px-2 py-1 font-mono text-lg font-bold tracking-wider">{issued.code}</code>
            <button
              type="button"
              className={`${btn} border border-ui-line hover:bg-ui-hover`}
              onClick={() => navigator.clipboard?.writeText(issued.code).then(() => setCopied(true))}
            >
              {copied ? '복사됨' : '복사'}
            </button>
            <button type="button" className={`${btn} border border-ui-line hover:bg-ui-hover`} onClick={() => setIssued(null)}>
              닫기
            </button>
          </div>
        </div>
      )}

      {error && (
        <p role="alert" className="mt-3 rounded-lg bg-red-500/10 px-3 py-2 text-sm font-semibold text-red-600 dark:text-red-400">
          {error}
        </p>
      )}

      <ul className="mt-3 divide-y divide-ui-line text-sm">
        {codes.length === 0 && <li className="py-2 text-ui-ink-muted">발급한 학과 입력코드가 없습니다.</li>}
        {codes.map((c) => (
          <li key={c.id} className="flex flex-wrap items-center gap-2 py-2">
            <div className="min-w-0 flex-1">
              <b>{c.label}</b>
              <span className="ml-1 text-xs text-ui-ink-muted">
                {c.depts.map((id) => findDepartment(data.colleges, id)?.name ?? id).join(', ')} · {new Date(c.createdAt).toLocaleDateString('ko-KR')} 발급
              </span>
            </div>
            {confirming === c.id ? (
              <span className="flex gap-1.5">
                <button type="button" className={`${btn} bg-red-600 text-white`} disabled={busy} onClick={() => revoke(c.id)}>
                  폐기
                </button>
                <button type="button" className={`${btn} border border-ui-line`} onClick={() => setConfirming(null)}>
                  취소
                </button>
              </span>
            ) : (
              <button type="button" className={`${btn} border border-ui-line hover:bg-ui-hover`} onClick={() => setConfirming(c.id)}>
                폐기
              </button>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}
