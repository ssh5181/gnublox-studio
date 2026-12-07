import { NavLink, useLocation } from 'react-router-dom'
import { LockIcon } from '../../editor/EditorGate'
import { useEditor } from '../../editor/editorContext'
import { GNULogo } from './GNULogo'

export function AppHeader() {
  const { session, openLogin, logout } = useEditor()
  const inStudio = useLocation().pathname.startsWith('/studio')
  const link = ({ isActive }: { isActive: boolean }) =>
    `rounded px-2.5 py-1.5 text-sm font-semibold sm:px-3 ${isActive ? 'bg-gnu-blue text-white' : 'text-ui-ink hover:bg-ui-hover'}`
  return (
    <header className="no-print sticky top-0 z-10 border-b border-ui-line bg-ui-surface/95 backdrop-blur">
      {session && <div className="h-1 bg-gnu-gold" aria-hidden />}
      <div className="mx-auto flex h-14 max-w-7xl items-center gap-2 px-4 sm:gap-3">
        <GNULogo variant="emblem-c" className="h-9 w-9 shrink-0" />
        <div className="min-w-0 leading-tight">
          <div className="truncate text-sm font-extrabold text-ui-ink sm:text-[15px]">GNUBLOX 교육과정 가이드북</div>
          <div className="hidden text-[11px] text-ui-ink-muted sm:block">GNU Block based Learning Organization for X</div>
        </div>
        <nav className="ml-auto flex shrink-0 items-center gap-1">
          {session ? (
            <>
              <NavLink to="/" className={() => link({ isActive: !inStudio })}>가이드북</NavLink>
              <NavLink to="/studio" className={link}>입력</NavLink>
              <span
                className="ml-1 hidden items-center gap-1 rounded-full bg-gnu-gold/15 px-2.5 py-1 text-xs font-bold text-gnu-gold md:inline-flex"
                title={`${session.role === 'admin' ? '본부' : '학과'} 입력코드로 들어왔습니다`}
              >
                <LockIcon className="h-3.5 w-3.5" />
                입력자모드 · {session.label}
              </span>
              <button
                type="button"
                onClick={logout}
                className="ml-1 rounded border border-ui-line px-2.5 py-1.5 text-xs font-semibold hover:bg-ui-hover"
              >
                종료
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={openLogin}
              className="inline-flex items-center gap-1.5 rounded-lg border border-ui-line px-2.5 py-1.5 text-sm font-semibold text-ui-ink hover:border-gnu-blue hover:text-gnu-blue"
            >
              <LockIcon className="h-4 w-4" />
              입력자모드
            </button>
          )}
        </nav>
      </div>
    </header>
  )
}
