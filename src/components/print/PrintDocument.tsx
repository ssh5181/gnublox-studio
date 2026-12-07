import { Fragment } from 'react'
import { DeptModuleTable } from './DeptModuleTable'
import { DeptRoadmapPrint } from './DeptRoadmapPrint'
import type { PrintDocumentProps } from './printTypes'

/**
 * A4 세로 인쇄 문서. 화면에서는 숨겨지고(.print-document) 인쇄 시에만 나타난다.
 * preview=true면 화면용 미리보기 컨테이너(.print-preview)로 렌더링한다.
 * 학과마다 Part 1(모듈 구성표) → Part 2(이수체계도 로드맵). 표지·목차·안내·간지(5단계)는 이후 추가.
 */
export function PrintDocument({ meta, departments, preview = false }: PrintDocumentProps & { preview?: boolean }) {
  return (
    <div className={preview ? 'print-preview' : 'print-document'} aria-hidden={!preview}>
      {departments.map((d) => (
        <Fragment key={d.id}>
          <DeptModuleTable dept={d} meta={meta} />
          <DeptRoadmapPrint dept={d} meta={meta} />
        </Fragment>
      ))}
    </div>
  )
}
