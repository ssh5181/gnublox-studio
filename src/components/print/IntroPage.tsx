import { CAREER_TRACKS, FLEX_PROGRAMS, INTRO } from '../../content/guidebook'
import { CAREER_HEX } from './printColors'
import type { PrintMeta } from './printTypes'

/** 교과목 블록 → 모듈 조립 → 역량 인증 흐름 다이어그램 (인라인 SVG, 벡터 인쇄) */
function AssemblyDiagram() {
  const block = (x: number, y: number, fill: string, label: string) => (
    <g key={`${x}-${y}`}>
      <rect x={x} y={y} width="26" height="13" rx="1.6" fill={fill} />
      <text x={x + 13} y={y + 8.6} textAnchor="middle" fontSize="5" fontWeight="700" fill="#fff">{label}</text>
    </g>
  )
  const arrow = (x: number) => (
    <g key={x}>
      <line x1={x} y1="38" x2={x + 14} y2="38" stroke="#BCBEC0" strokeWidth="1.2" />
      <path d={`M ${x + 14} 34.5 L ${x + 19} 38 L ${x + 14} 41.5 Z`} fill="#BCBEC0" />
    </g>
  )
  return (
    <svg viewBox="0 0 186 78" className="p-diagram" role="img" aria-label="교과목 블록을 모듈로 조립해 역량을 인증받는 흐름">
      <text x="20" y="9" textAnchor="middle" fontSize="5.6" fontWeight="700" fill="#43525A">① 전공 교과목</text>
      {block(7, 14, '#7DD3FC', '전기')}
      {block(7, 31, '#009EDB', '전필')}
      {block(7, 48, '#BCBEC0', '전선')}
      {arrow(38)}
      <text x="88" y="9" textAnchor="middle" fontSize="5.6" fontWeight="700" fill="#43525A">② 진로 모듈 조립 (9~15학점)</text>
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <rect x={62 + i * 17} y="17" width="15" height="42" rx="2" fill="#EBF7FC" stroke={['#009EDB', '#0D9488', '#B3A177'][i]} strokeWidth="1.2" />
          <rect x={64 + i * 17} y="20" width="11" height="7" rx="1" fill={['#009EDB', '#0D9488', '#B3A177'][i]} />
          <rect x={64 + i * 17} y="30" width="11" height="7" rx="1" fill={['#009EDB', '#0D9488', '#B3A177'][i]} opacity="0.7" />
          <rect x={64 + i * 17} y="40" width="11" height="7" rx="1" fill={['#009EDB', '#0D9488', '#B3A177'][i]} opacity="0.45" />
          <text x={69.5 + i * 17} y="56" textAnchor="middle" fontSize="4.6" fontWeight="700" fill="#43525A">{['연구', '취업', '창업'][i]}</text>
        </g>
      ))}
      {arrow(118)}
      <text x="160" y="9" textAnchor="middle" fontSize="5.6" fontWeight="700" fill="#43525A">③ 역량 인증</text>
      <circle cx="160" cy="34" r="15" fill="#B3A177" />
      <circle cx="160" cy="34" r="11.5" fill="none" stroke="#fff" strokeWidth="0.8" />
      <text x="160" y="32" textAnchor="middle" fontSize="5.4" fontWeight="800" fill="#fff">GNUBLOX</text>
      <text x="160" y="39" textAnchor="middle" fontSize="4.4" fontWeight="700" fill="#fff">CERTIFIED</text>
      <text x="160" y="58" textAnchor="middle" fontSize="4.6" fill="#43525A">디지털 배지 · 이수증</text>
    </svg>
  )
}

/** p.3 GNUBLOX 교육과정의 이해 */
export function IntroPage({ meta }: { meta: PrintMeta }) {
  return (
    <section className="print-page p-section">
      <header className="p-section__head">
        <span>{meta.academicYear} GNUBLOX 교육과정</span>
        <h2>GNUBLOX 교육과정의 이해</h2>
      </header>
      <p className="p-lead">{INTRO.lead}</p>
      <div className="p-points">
        {INTRO.points.map((p, i) => (
          <div key={p.title} className="p-point">
            <span className="p-point__no">{String(i + 1).padStart(2, '0')}</span>
            <b>{p.title}</b>
            <p>{p.body}</p>
          </div>
        ))}
      </div>

      <h3 className="p-subhead">모듈 조립에서 역량 인증까지</h3>
      <AssemblyDiagram />

      <h3 className="p-subhead">진로 맞춤형 모듈 구성</h3>
      <div className="p-tracks">
        {CAREER_TRACKS.map((t) => (
          <div key={t.career} className="p-track" style={{ borderTopColor: CAREER_HEX[t.career] }}>
            <b style={{ color: CAREER_HEX[t.career] }}>{t.title}</b>
            <p>{t.body}</p>
            <span>모듈코드 예: {t.career}A, {t.career}B …</span>
          </div>
        ))}
      </div>

      <h3 className="p-subhead">유연학사제도 연계</h3>
      <div className="p-flex">
        {FLEX_PROGRAMS.map((f) => (
          <div key={f.name}>
            <b>{f.name}</b>
            <p>{f.body}</p>
          </div>
        ))}
      </div>
    </section>
  )
}
