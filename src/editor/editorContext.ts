import { createContext, useContext } from 'react'
import type { EditorSession } from './editorApi'

export interface EditorState {
  session: EditorSession | null
  token: string | null
  /** 입력코드 창 열기 */
  openLogin: () => void
  login: (code: string) => Promise<void>
  logout: () => void
  /** 본부 입력자모드인지 (학과 화면의 '이 학과 수정하기' 표시용) */
  canEdit: (deptId: string) => boolean
}

export const EditorContext = createContext<EditorState | null>(null)

export function useEditor(): EditorState {
  const v = useContext(EditorContext)
  if (!v) throw new Error('EditorProvider 안에서 써야 합니다.')
  return v
}
