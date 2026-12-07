import { NavLink } from 'react-router-dom'
import { STUDIO_ENABLED } from '../../config'
import { GNULogo } from './GNULogo'

export function AppHeader() {
  const link = ({ isActive }: { isActive: boolean }) =>
    `rounded px-3 py-1.5 text-sm font-semibold ${isActive ? 'bg-gnu-blue text-white' : 'text-gnu-grey hover:bg-gnu-blue-tint'}`
  return (
    <header className="no-print sticky top-0 z-10 border-b border-gnu-silver/60 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4">
        <GNULogo variant="emblem-c" className="h-9 w-9" />
        <div className="leading-tight">
          <div className="text-[15px] font-extrabold text-gnu-grey">GNUBLOX 교육과정 가이드북</div>
          <div className="text-[11px] text-gnu-grey/70">GNU Block based Learning Organization for X</div>
        </div>
        <nav className="ml-auto flex gap-1">
          <NavLink to="/" end className={link}>가이드북</NavLink>
          {STUDIO_ENABLED && <NavLink to="/studio" className={link}>Studio</NavLink>}
        </nav>
      </div>
    </header>
  )
}
