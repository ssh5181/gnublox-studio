import type { College } from '../../types/curriculum'
import { GNULogo } from '../common/GNULogo'
import type { PrintMeta } from './printTypes'

/** 단과대 간지: 새 단과대가 시작될 때 1쪽 */
export function CollegeDivider({ college, index, meta }: { college: College; index: number; meta: PrintMeta }) {
  return (
    <section className="print-page p-divider">
      <GNULogo variant="emblem-a" tone="color" className="p-divider__watermark" />
      <div className="p-divider__bar" />
      <div className="p-divider__no">{String(index + 1).padStart(2, '0')}</div>
      <h2 className="p-divider__name">{college.name}</h2>
      <div className="p-divider__sub">{meta.academicYear} GNUBLOX 모듈형 전공교육과정</div>
      <ul className="p-divider__depts">
        {college.departments.map((d) => (
          <li key={d.id}>
            <span>{d.name}</span>
            <em>모듈 {d.modules.length}</em>
          </li>
        ))}
      </ul>
    </section>
  )
}
