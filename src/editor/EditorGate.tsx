import type { ReactNode } from 'react'
import { useEditor } from './editorContext'

/** 입력자모드가 아니면 입력 화면 대신 안내를 보여 준다 */
export function EditorGate({ children }: { children: ReactNode }) {
  const { session, openLogin } = useEditor()
  if (session) return <>{children}</>
  return (
    <main className="mx-auto max-w-xl px-4 py-16 text-center">
      <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-gnu-blue/10 text-gnu-blue">
        <LockIcon className="h-7 w-7" />
      </div>
      <h1 className="mt-4 text-xl font-extrabold">입력자모드에서 쓰는 화면입니다</h1>
      <p className="mt-2 text-sm leading-relaxed text-ui-ink-muted">
        교육혁신처가 공문으로 접수한 학과 신청서식을 한꺼번에 올려 검증하고, 공개 화면에 반영하는 곳입니다. 본부 입력코드를 넣으면 시작할 수 있습니다.
      </p>
      <button type="button" onClick={openLogin} className="mt-6 rounded-lg bg-gnu-blue px-4 py-2 text-sm font-bold text-white hover:brightness-110">
        입력코드 넣기
      </button>
    </main>
  )
}

export function LockIcon({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" className={className} aria-hidden>
      <path
        fill="currentColor"
        d="M10 2a4 4 0 0 0-4 4v2H5a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6a2 2 0 0 0-2-2h-1V6a4 4 0 0 0-4-4Zm-2 6V6a2 2 0 1 1 4 0v2H8Zm2 3a1.5 1.5 0 0 1 .75 2.8V15a.75.75 0 0 1-1.5 0v-1.2A1.5 1.5 0 0 1 10 11Z"
      />
    </svg>
  )
}
