import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AppHeader } from './components/common/AppHeader'
import { CurriculumProvider } from './data/CurriculumProvider'
import { EditorGate } from './editor/EditorGate'
import { EditorProvider } from './editor/EditorProvider'
import ViewerPage from './pages/ViewerPage'

// 입력 화면(Studio)은 입력자모드에서만 내려받는 별도 묶음으로 나눈다. 학생 화면에는 포함되지 않는다.
const StudioPage = lazy(() => import('./pages/StudioPage'))

export default function App() {
  return (
    <BrowserRouter>
      <CurriculumProvider>
        <EditorProvider>
          <AppHeader />
          <Suspense fallback={<div className="p-8 text-sm">불러오는 중…</div>}>
            <Routes>
              <Route path="/studio/*" element={<StudioRoute />} />
              <Route path="/*" element={<ViewerPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </EditorProvider>
      </CurriculumProvider>
    </BrowserRouter>
  )
}

function StudioRoute() {
  return (
    <EditorGate>
      <StudioPage />
    </EditorGate>
  )
}
