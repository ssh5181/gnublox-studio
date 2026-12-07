import { Fragment } from 'react'
import type { College, Department } from '../../types/curriculum'
import { CollegeDivider } from './CollegeDivider'
import { CoverPage } from './CoverPage'
import { DeptModuleTable } from './DeptModuleTable'
import { DeptRoadmapPrint } from './DeptRoadmapPrint'
import { FaqPage } from './FaqPage'
import { IntroPage } from './IntroPage'
import { TocPage } from './TocPage'
import type { PrintMeta } from './printTypes'

export type PrintScope = 'all' | 'selected'

interface Props {
  meta: PrintMeta
  /** 전체 데이터 (합본 목차·간지용) */
  colleges: College[]
  /** scope=selected일 때 출력할 학과 */
  departments: Department[]
  scope: PrintScope
  preview?: boolean
}

function DeptPages({ dept, meta }: { dept: Department; meta: PrintMeta }) {
  return (
    <>
      <DeptModuleTable dept={dept} meta={meta} />
      <DeptRoadmapPrint dept={dept} meta={meta} />
    </>
  )
}

/**
 * A4 세로 인쇄 문서. 화면에서는 숨겨지고(.print-document) 인쇄 시에만 나타난다.
 * preview=true면 화면용 미리보기 컨테이너(.print-preview)로 렌더링한다.
 *
 * - 전체 합본: 표지 → 목차 → GNUBLOX 이해 → 보는 법·FAQ → (단과대 간지 → 학과 Part 1·2)…
 * - 선택 학과: 학과 Part 1·2만
 */
export function PrintDocument({ meta, colleges, departments, scope, preview = false }: Props) {
  return (
    <div className={preview ? 'print-preview' : 'print-document'} aria-hidden={!preview}>
      {scope === 'all' ? (
        <>
          <CoverPage meta={meta} />
          <TocPage colleges={colleges} meta={meta} />
          <IntroPage meta={meta} />
          <FaqPage meta={meta} />
          {colleges.map((c, i) => (
            <Fragment key={c.name}>
              <CollegeDivider college={c} index={i} meta={meta} />
              {c.departments.map((d) => (
                <DeptPages key={d.id} dept={d} meta={meta} />
              ))}
            </Fragment>
          ))}
        </>
      ) : (
        departments.map((d) => <DeptPages key={d.id} dept={d} meta={meta} />)
      )}
    </div>
  )
}
