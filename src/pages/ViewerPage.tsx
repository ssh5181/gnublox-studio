import { useEffect, useState } from 'react'
import { Navigate, Route, Routes, useLocation, useParams } from 'react-router-dom'
import { PrintDocument } from '../components/print/PrintDocument'
import { AboutView } from '../components/viewer/AboutView'
import { DeptView } from '../components/viewer/DeptView'
import { ViewerHome } from '../components/viewer/ViewerHome'
import { ViewerNav } from '../components/viewer/ViewerNav'
import { useCurriculum } from '../data/curriculumContext'
import type { CurriculumData } from '../types/curriculum'
import { usePersistentState } from '../hooks/usePersistentState'
import { findDepartment } from '../utils/viewer'

const printMetaOf = (data: CurriculumData) => ({
  academicYear: data.meta.academicYear,
  title: data.meta.title,
  publisher: data.meta.publisher,
})

function DeptRoute({
  selections,
  setSelections,
}: {
  selections: Record<string, string[]>
  setSelections: (f: (s: Record<string, string[]>) => Record<string, string[]>) => void
}) {
  const { data, ready } = useCurriculum()
  const { deptId = '' } = useParams()
  const dept = findDepartment(data.colleges, deptId)
  // 서버의 최신 공개본에만 있는 학과일 수 있으니, 받아 오기 전에는 기다린다
  if (!dept) return ready ? <Navigate to="/" replace /> : <p className="p-6 text-sm text-ui-ink-muted">불러오는 중…</p>

  const print = () => {
    const prev = document.title
    document.title = `${data.meta.academicYear} GNUBLOX ${dept.name}`
    const restore = () => {
      document.title = prev
      window.removeEventListener('afterprint', restore)
    }
    window.addEventListener('afterprint', restore)
    window.print()
  }

  return (
    <DeptView
      key={dept.id}
      dept={dept}
      selectedKeys={selections[dept.id] ?? []}
      onSelectedChange={(keys) => setSelections((s) => ({ ...s, [dept.id]: keys }))}
      onPrint={print}
    />
  )
}

/** 인쇄 전용: 현재 학과 Part 1·2만 출력 (화면에서는 숨김) */
function DeptPrint() {
  const { data } = useCurriculum()
  const { deptId = '' } = useParams()
  const dept = findDepartment(data.colleges, deptId)
  return dept ? <PrintDocument meta={printMetaOf(data)} colleges={data.colleges} departments={[dept]} scope="selected" /> : null
}

/**
 * 학생용 Viewer (/). 공개 데이터(서버 공개본, 없으면 내장 JSON)를 읽는다.
 * - /            처음 화면 (단과대별 학과 카드)
 * - /about       GNUBLOX 소개·FAQ
 * - /dept/:id    학과 상세 (진로 필터, 인터랙티브 로드맵, 이수 시뮬레이터, PDF 저장)
 */
export default function ViewerPage() {
  const { data } = useCurriculum()
  const location = useLocation()
  const activeDeptId = location.pathname.startsWith('/dept/')
    ? decodeURIComponent(location.pathname.slice(6))
    : undefined
  const [navOpen, setNavOpen] = useState(false)
  const [selections, setSelections] = usePersistentState<Record<string, string[]>>('gnublox.viewer.selections', {})

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [location.pathname])

  return (
    <>
      <div className="no-print mx-auto max-w-7xl px-4 py-6 lg:flex lg:gap-6 lg:py-8">
        <aside className="mb-5 lg:sticky lg:top-20 lg:mb-0 lg:max-h-[calc(100vh-6rem)] lg:w-60 lg:shrink-0 lg:overflow-y-auto">
          <button
            type="button"
            onClick={() => setNavOpen((o) => !o)}
            aria-expanded={navOpen}
            className="flex w-full items-center justify-between rounded-lg border border-ui-line bg-ui-surface px-3 py-2 text-sm font-bold lg:hidden"
          >
            학과 찾기 · 검색
            <span className={`text-xs transition ${navOpen ? 'rotate-180' : ''}`}>▼</span>
          </button>
          <div
            className={`${navOpen ? 'mt-2 block rounded-lg border border-ui-line bg-ui-surface p-3' : 'hidden'} lg:block lg:border-0 lg:bg-transparent lg:p-0`}
          >
            <ViewerNav data={data} activeDeptId={activeDeptId} onNavigate={() => setNavOpen(false)} />
          </div>
        </aside>
        <main className="min-w-0 flex-1">
          <Routes>
            <Route index element={<ViewerHome data={data} />} />
            <Route path="about" element={<AboutView />} />
            <Route path="dept/:deptId" element={<DeptRoute selections={selections} setSelections={setSelections} />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
      <Routes>
        <Route path="dept/:deptId" element={<DeptPrint />} />
        <Route path="*" element={null} />
      </Routes>
    </>
  )
}
