import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { LockIcon } from '../../editor/EditorGate'
import { useEditor } from '../../editor/editorContext'
import { GNULogo } from './GNULogo'

export function AppHeader() {
  const { session, openLogin, logout } = useEditor()
  const inStudio = useLocation().pathname.startsWith('/studio')
  const navigate = useNavigate()
  // 입력 화면에서 종료하면 잠금 안내 대신 가이드 화면으로 돌아간다
  const endSession = () => {
    logout()
    if (inStudio) navigate('/')
  }
  const link = ({ isActive }: { isActive: boolean }) =>
    `rounded px-2.5 py-1.5 text-sm font-semibold sm:px-3 ${isActive ? 'bg-gnu-blue text-white' : 'text-ui-ink hover:bg-ui-hover'}`
  return (
    <header className="no-print sticky top-0 z-10 border-b border-ui-line bg-ui-surface/95 backdrop-blur">
      {session && <div className="h-1 bg-gnu-gold" aria-hidden />}
      <div className="mx-auto flex h-14 max-w-7xl items-center gap-2 px-4 sm:gap-3">
        <Link to="/" className="flex min-w-0 items-center gap-2 sm:gap-3" title="가이드 첫 화면으로">
          <GNULogo variant="emblem-c" className="h-9 w-9 shrink-0" />
          <div className="min-w-0 leading-tight">
            <div className="truncate text-sm font-extrabold text-ui-ink sm:text-[15px]">GNUBLOX 교육과정 가이드북</div>
            <div className="hidden text-[11px] text-ui-ink-muted sm:block">GNU Block based Learning Organization for X</div>
          </div>
        </Link>
        <nav className="ml-auto flex shrink-0 items-center gap-1">
          {session ? (
            <>
              <NavLink to="/" className={() => link({ isActive: !inStudio })} title="학생용 가이드 화면으로 이동 (입력자모드는 유지)">
                가이드 보기
              </NavLink>
              <NavLink to="/studio" className={link} title="입력 화면으로 이동">입력 화면</NavLink>
              <span
                className="ml-1 hidden items-center gap-1 rounded-full bg-gnu-gold/15 px-2.5 py-1 text-xs font-bold text-gnu-gold md:inline-flex"
                title="본부 입력코드로 들어왔습니다"
              >
                <LockIcon className="h-3.5 w-3.5" />
                입력자모드 · {session.label}
              </span>
              <button
                type="button"
                onClick={endSession}
                title="입력자모드를 끝내고 가이드 화면으로"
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
