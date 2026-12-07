import { DeptModuleTable } from './DeptModuleTable'
import type { PrintDocumentProps } from './printTypes'

/**
 * A4 세로 인쇄 문서. 화면에서는 숨겨지고(.print-document) 인쇄 시에만 나타난다.
 * preview=true면 화면용 미리보기 컨테이너(.print-preview)로 렌더링한다.
 * 3단계: 학과 Part 1(모듈 구성표). 로드맵(4단계), 표지·목차·안내·간지(5단계)는 이후 추가.
 */
export function PrintDocument({ meta, departments, preview = false }: PrintDocumentProps & { preview?: boolean }) {
  return (
    <div className={preview ? 'print-preview' : 'print-document'} aria-hidden={!preview}>
      {departments.map((d) => (
        <DeptModuleTable key={d.id} dept={d} meta={meta} />
      ))}
    </div>
  )
}
