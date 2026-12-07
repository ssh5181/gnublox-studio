import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AppHeader } from './components/common/AppHeader'
import ViewerPage from './pages/ViewerPage'

// Studio는 VITE_ENABLE_STUDIO=true일 때만 포함된다 (개발 서버·내부 빌드). 기본 빌드(공개용)에서는
// 이 import가 제거되어 Studio 코드가 번들에 들어가지 않는다.
// (config 상수 대신 import.meta.env를 직접 써야 빌드 시 상수 접기로 import가 제거된다)
const StudioPage = import.meta.env.VITE_ENABLE_STUDIO === 'true' ? lazy(() => import('./pages/StudioPage')) : null

export default function App() {
  return (
    <BrowserRouter>
      <AppHeader />
      <Suspense fallback={<div className="p-8 text-sm">불러오는 중…</div>}>
        <Routes>
          <Route path="/*" element={<ViewerPage />} />
          {StudioPage && <Route path="/studio/*" element={<StudioPage />} />}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  )
}
