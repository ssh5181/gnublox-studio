import { NavLink, useLocation } from 'react-router-dom'
import { STUDIO_ENABLED } from '../../config'
import { GNULogo } from './GNULogo'

export function AppHeader() {
  const inStudio = useLocation().pathname.startsWith('/studio')
  const link = ({ isActive }: { isActive: boolean }) =>
    `rounded px-3 py-1.5 text-sm font-semibold ${isActive ? 'bg-gnu-blue text-white' : 'text-ui-ink hover:bg-ui-hover'}`
  return (
    <header className="no-print sticky top-0 z-10 border-b border-ui-line bg-ui-surface/95 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-7xl items-center gap-3 px-4">
        <GNULogo variant="emblem-c" className="h-9 w-9 shrink-0" />
        <div className="leading-tight">
          <div className="text-sm font-extrabold text-ui-ink sm:text-[15px]">GNUBLOX 교육과정 가이드북</div>
          <div className="hidden text-[11px] text-ui-ink-muted sm:block">GNU Block based Learning Organization for X</div>
        </div>
        <nav className="ml-auto flex gap-1">
          <NavLink to="/" className={() => link({ isActive: !inStudio })}>가이드북</NavLink>
          {STUDIO_ENABLED && <NavLink to="/studio" className={link}>Studio</NavLink>}
        </nav>
      </div>
    </header>
  )
}
