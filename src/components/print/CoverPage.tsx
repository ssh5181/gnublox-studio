import { GNULogo } from '../common/GNULogo'
import { GUIDEBOOK_EN_SUBTITLE, GUIDEBOOK_EN_TITLE } from '../../content/guidebook'
import type { PrintMeta } from './printTypes'

/** p.1 표지: 여백 없는 A4 전면(named page `cover`), GNU Blue 기하 블록 */
export function CoverPage({ meta }: { meta: PrintMeta }) {
  return (
    <section className="print-page p-cover">
      <div className="p-cover__band">
        <svg className="p-cover__blocks" viewBox="0 0 210 150" preserveAspectRatio="xMidYMid slice" aria-hidden>
          {/* 모듈(블록) 조립을 상징하는 기하 패턴 */}
          <rect x="132" y="18" width="30" height="30" rx="2" fill="#fff" opacity="0.16" />
          <rect x="166" y="18" width="30" height="30" rx="2" fill="#fff" opacity="0.28" />
          <rect x="166" y="52" width="30" height="30" rx="2" fill="#fff" opacity="0.12" />
          <rect x="132" y="52" width="30" height="30" rx="2" fill="#B3A177" opacity="0.9" />
          <rect x="98" y="52" width="30" height="30" rx="2" fill="#fff" opacity="0.08" />
          <rect x="132" y="86" width="30" height="30" rx="2" fill="#0D9488" opacity="0.85" />
          <rect x="166" y="86" width="30" height="30" rx="2" fill="#fff" opacity="0.2" />
          <rect x="166" y="120" width="30" height="30" rx="2" fill="#fff" opacity="0.1" />
        </svg>
        <GNULogo variant="emblem-a" tone="white" className="p-cover__watermark" />
        <div className="p-cover__titles">
          <div className="p-cover__year">{meta.academicYear}</div>
          <h1 className="p-cover__title">{meta.title}</h1>
          <div className="p-cover__en">{GUIDEBOOK_EN_TITLE}</div>
          <div className="p-cover__en-sub">{GUIDEBOOK_EN_SUBTITLE}</div>
        </div>
      </div>
      <div className="p-cover__body">
        <p className="p-cover__tagline">
          나의 진로(X)에 맞춰 전공 블록을 조립하는
          <br />
          <b>모듈형 전공교육과정</b>
        </p>
        <ul className="p-cover__tracks">
          <li style={{ borderColor: '#009EDB' }}><b style={{ color: '#009EDB' }}>연구</b>Research</li>
          <li style={{ borderColor: '#0D9488' }}><b style={{ color: '#0D9488' }}>취업</b>Career</li>
          <li style={{ borderColor: '#B3A177' }}><b style={{ color: '#B3A177' }}>창업</b>Startup</li>
        </ul>
      </div>
      <footer className="p-cover__footer">
        <GNULogo variant="signature" className="p-cover__signature" />
        <div className="p-cover__publisher">{meta.publisher}</div>
      </footer>
    </section>
  )
}
