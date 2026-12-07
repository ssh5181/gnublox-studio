import { useCallback, useMemo, useState, type ReactNode } from 'react'
import { editorApi, type EditorSession } from './editorApi'
import { EditorContext, type EditorState } from './editorContext'
import { EditorLoginDialog } from './EditorLoginDialog'

const KEY = 'gnublox.editor.session'

interface Stored {
  token: string
  session: EditorSession
}

/** 입력자모드 상태. 탭을 닫으면 사라지도록 sessionStorage에 둔다 (8시간 뒤 만료) */
function readStored(): Stored | null {
  try {
    const v = JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as Stored | null
    return v && v.session.exp > Date.now() ? v : null
  } catch {
    return null
  }
}

export function EditorProvider({ children }: { children: ReactNode }) {
  const [stored, setStored] = useState<Stored | null>(readStored)
  const [loginOpen, setLoginOpen] = useState(false)

  const login = useCallback(async (code: string) => {
    const res = await editorApi.login(code)
    sessionStorage.setItem(KEY, JSON.stringify(res))
    setStored(res)
  }, [])

  const logout = useCallback(() => {
    sessionStorage.removeItem(KEY)
    setStored(null)
  }, [])

  const value = useMemo<EditorState>(
    () => ({
      session: stored?.session ?? null,
      token: stored?.token ?? null,
      openLogin: () => setLoginOpen(true),
      login,
      logout,
      canEdit: (deptId) => !!stored && (stored.session.role === 'admin' || stored.session.depts.includes(deptId)),
    }),
    [stored, login, logout],
  )

  return (
    <EditorContext.Provider value={value}>
      {children}
      {loginOpen && <EditorLoginDialog onClose={() => setLoginOpen(false)} />}
    </EditorContext.Provider>
  )
}
