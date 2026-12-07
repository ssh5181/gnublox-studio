import { CareerTag } from '../components/common/CareerTag'
import { publishedCurriculum } from '../data'

/**
 * Viewer 모드 (/). 1단계에서는 배포 JSON 로드 확인용 목록만 보여준다.
 * 네비게이션·검색·인터랙티브 로드맵·이수 시뮬레이터는 6단계에서 구현한다.
 */
export default function ViewerPage() {
  const { meta, colleges } = publishedCurriculum
  return (
    <main className="mx-auto max-w-7xl px-4 py-8">
      <p className="text-sm font-semibold text-gnu-blue">{meta.academicYear}</p>
      <h1 className="mt-1 text-2xl font-extrabold">{meta.title}</h1>
      <p className="mt-1 text-sm text-ui-ink-muted">{meta.publisher}</p>

      <div className="mt-8 space-y-6">
        {colleges.map((college) => (
          <section key={college.name}>
            <h2 className="border-l-4 border-gnu-blue pl-2 text-lg font-bold">{college.name}</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {college.departments.map((d) => (
                <article key={d.id} className="rounded-lg border border-ui-line bg-ui-surface p-4">
                  <h3 className="font-bold">{d.name}</h3>
                  <ul className="mt-2 space-y-1 text-sm">
                    {d.modules.map((m) => (
                      <li key={m.code} className="flex items-center gap-2">
                        <CareerTag career={m.career} />
                        <span className="font-semibold">{m.code}</span>
                        <span className="truncate">{m.name}</span>
                        <span className="ml-auto shrink-0 text-xs text-ui-ink-muted">
                          {m.minCredits}/{m.totalCredits}학점 · {m.courses.length}과목
                        </span>
                      </li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          </section>
        ))}
      </div>
    </main>
  )
}
