import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { useEditor } from './editorContext'

/** 입력코드 입력 창 */
export function EditorLoginDialog({ onClose }: { onClose: () => void }) {
  const { login } = useEditor()
  const navigate = useNavigate()
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    ref.current?.showModal()
  }, [])

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      await login(code)
      onClose()
      navigate('/studio')
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-labelledby="editor-login-title"
      className="no-print m-auto w-[min(26rem,calc(100vw-2rem))] rounded-2xl border border-ui-line bg-ui-surface p-0 text-ui-ink shadow-2xl backdrop:bg-black/50"
    >
      <form onSubmit={submit} className="p-6">
        <h2 id="editor-login-title" className="text-lg font-extrabold">입력자모드</h2>
        <p className="mt-1 text-sm leading-relaxed text-ui-ink-muted">
          교육혁신처 또는 학과 담당자에게 받은 입력코드를 넣으세요. 학과 코드는 담당 학과만 수정·제출할 수 있습니다.
        </p>
        <label className="mt-4 block text-sm font-semibold" htmlFor="editor-code">
          입력코드
        </label>
        <input
          id="editor-code"
          autoFocus
          autoComplete="off"
          spellCheck={false}
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="예: GX7K-M3PQ-W9TD"
          className="mt-1 w-full rounded-lg border border-ui-line bg-ui-bg px-3 py-2 font-mono text-base tracking-wider outline-none focus:border-gnu-blue focus:ring-2 focus:ring-gnu-blue/25"
        />
        {error && (
          <p role="alert" className="mt-2 text-sm font-semibold text-red-600 dark:text-red-400">
            {error}
          </p>
        )}
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="rounded-lg border border-ui-line px-3.5 py-2 text-sm font-semibold hover:bg-ui-hover">
            취소
          </button>
          <button
            type="submit"
            disabled={busy || !code.trim()}
            className="rounded-lg bg-gnu-blue px-3.5 py-2 text-sm font-bold text-white hover:brightness-110 disabled:opacity-50"
          >
            {busy ? '확인 중…' : '입력자모드 시작'}
          </button>
        </div>
      </form>
    </dialog>
  )
}
