import { Link } from 'react-router-dom'
import type { CurriculumData } from '../../types/curriculum'
import { INTRO } from '../../content/guidebook'
import { CareerTag } from '../common/CareerTag'
import { Jinu } from '../common/Jinu'
import { deptPath } from './viewerTypes'

export function ViewerHome({ data }: { data: CurriculumData }) {
  const { meta, colleges } = data
  const depts = colleges.flatMap((c) => c.departments)
  const moduleCount = depts.reduce((s, d) => s + d.modules.length, 0)
  return (
    <div className="min-w-0">
      <section className="relative overflow-hidden rounded-2xl bg-gnu-blue p-6 text-white sm:p-8">
        {/* 지누(인사): 넓은 화면에서만 오른쪽에 둔다 */}
        <Jinu pose="hello" className="pointer-events-none absolute right-6 bottom-4 hidden h-40 w-auto md:block lg:right-10 lg:h-48" />
        <p className="text-sm font-semibold opacity-85">{meta.academicYear}</p>
        <h1 className="mt-1 text-2xl font-extrabold sm:text-3xl">{meta.title}</h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed opacity-95">{INTRO.lead}</p>
        <dl className="mt-5 flex flex-wrap gap-x-8 gap-y-2">
          {[
            ['단과대학', colleges.length],
            ['학과(전공)', depts.length],
            ['GNUBLOX 모듈', moduleCount],
          ].map(([label, n]) => (
            <div key={label}>
              <dt className="text-xs opacity-80">{label}</dt>
              <dd className="text-2xl font-extrabold">{n}</dd>
            </div>
          ))}
        </dl>
        <Link to="/about" className="mt-5 inline-block rounded-lg bg-white px-3.5 py-2 text-sm font-bold text-gnu-blue hover:bg-gnu-blue-tint">
          GNUBLOX 알아보기 →
        </Link>
      </section>

      <div className="mt-8 space-y-7">
        {colleges.map((college) => (
          <section key={college.name}>
            <h2 className="border-l-4 border-gnu-blue pl-2 text-lg font-bold">{college.name}</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {college.departments.map((d) => (
                <Link
                  key={d.id}
                  to={deptPath(d.id)}
                  className="group rounded-xl border border-ui-line bg-ui-surface p-4 transition hover:border-gnu-blue hover:shadow-md"
                >
                  <h3 className="font-bold group-hover:text-gnu-blue">{d.name}</h3>
                  <ul className="mt-2 space-y-1 text-sm">
                    {d.modules.map((m) => (
                      <li key={m.code} className="flex items-center gap-2">
                        <CareerTag career={m.career} />
                        <span className="shrink-0 font-semibold">{m.code}</span>
                        <span className="truncate">{m.name}</span>
                      </li>
                    ))}
                  </ul>
                </Link>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  )
}
