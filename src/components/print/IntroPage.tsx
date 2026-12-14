import type { ReactNode } from 'react'
import { CAREER_TRACKS, FLEX_PROGRAMS, INTRO } from '../../content/guidebook'
import { CareerIcon, FlexIcon, PointIcon } from './PrintIcons'
import { CAREER_HEX, CAREER_RING_ON_FILL } from './printColors'
import type { PrintMeta } from './printTypes'

/*
 * 인쇄·미리캔버스 PDF 가져오기에서 깨지지 않도록 SVG에 투명도(opacity)를 쓰지 않고,
 * 옅은 색은 미리 섞은 단색으로 적는다.
 */

/** 앞면 스터드 2개짜리 평면 블록 */
function FlatBrick({ x, y, w, h, fill, label, rotate = 0 }: { x: number; y: number; w: number; h: number; fill: string; label?: string; rotate?: number }) {
  const sw = Math.min(4, w / 3.2)
  return (
    <g transform={`translate(${x} ${y}) rotate(${rotate})`}>
      <rect x="0" y="0" width={w} height={h} rx="1.1" fill={fill} />
      <rect x={w * 0.27 - sw / 2} y="-1.7" width={sw} height="2" rx="0.7" fill={fill} />
      <rect x={w * 0.73 - sw / 2} y="-1.7" width={sw} height="2" rx="0.7" fill={fill} />
      {label && (
        <text x={w / 2} y={h / 2 + 1.2} textAnchor="middle" fontSize="3.4" fontWeight="800" fill="#fff">
          {label}
        </text>
      )}
    </g>
  )
}

/** 진로 모듈 탑 (아래가 진한 색) */
const TOWERS: { label: string; color: string; shades: string[] }[] = [
  { label: '연구', color: '#009EDB', shades: ['#009EDB', '#3EB4E2', '#7BCBEA'] },
  { label: '취업', color: '#0D9488', shades: ['#0D9488', '#47ADA3', '#82C6C0', '#B5DBD9'] },
  { label: '창업', color: '#B3A177', shades: ['#B3A177', '#C4B89A', '#D9D0BA'] },
]

function StepTitle({ n, x, children }: { n: number; x: number; children: string }) {
  return (
    <g transform={`translate(${x} 5)`}>
      <circle cx="3.2" cy="3.2" r="3.2" fill="#43525A" />
      <text x="3.2" y="4.7" textAnchor="middle" fontSize="4" fontWeight="800" fill="#fff">
        {n}
      </text>
      <text x="8.4" y="4.6" fontSize="4.4" fontWeight="800" fill="#43525A">
        {children}
      </text>
    </g>
  )
}

/** 교과목 블록 → 모듈 조립 → 역량 인증 흐름 (인라인 SVG, 벡터 인쇄) */
function AssemblyDiagram() {
  return (
    <svg viewBox="0 0 178 60" className="p-journey" role="img" aria-label="교과목 블록을 모듈로 조립해 역량을 인증받는 흐름">
      <rect x="0" y="0" width="178" height="60" rx="4" fill="#F6F8F9" />
      <path d="M 40 30 L 66 30 M 112 30 L 138 30" stroke="#BCBEC0" strokeWidth="1" strokeDasharray="1.4 1.6" />
      <path d="M 64 27.4 L 68 30 L 64 32.6 Z M 136 27.4 L 140 30 L 136 32.6 Z" fill="#BCBEC0" />

      {/* ① 전공 교과목 고르기: 경상국립대 전공 이수구분은 전필·전선 두 가지 */}
      <StepTitle n={1} x={6}>
        전공 교과목 고르기
      </StepTitle>
      <FlatBrick x={11} y={29} w={13} h={7} fill="#009EDB" label="전필" />
      <FlatBrick x={25} y={30} w={13} h={7} fill="#BCBEC0" label="전선" rotate={6} />
      <FlatBrick x={16} y={39} w={13} h={7} fill="#6F8089" label="전선" rotate={-4} />
      <text x="22" y="56" textAnchor="middle" fontSize="3.6" fill="#5F6D74">
        진로 역량별로 3~5과목씩
      </text>

      {/* ② 진로 모듈 조립 */}
      <StepTitle n={2} x={70}>
        진로 모듈 조립
      </StepTitle>
      {TOWERS.map((t, i) => {
        const x = 72 + i * 14
        return (
          <g key={t.label}>
            {t.shades.map((c, k) => {
              const y = 37 - k * 6.6
              const top = k === t.shades.length - 1
              return top ? <FlatBrick key={k} x={x} y={y} w={11} h={6} fill={c} /> : <rect key={k} x={x} y={y} width="11" height="6" rx="1" fill={c} />
            })}
            <text x={x + 5.5} y="48" textAnchor="middle" fontSize="3.4" fontWeight="800" fill={t.color}>
              {t.label}
            </text>
          </g>
        )
      })}
      <text x="91" y="56" textAnchor="middle" fontSize="3.6" fill="#5F6D74">
        모듈당 9~15학점
      </text>

      {/* ③ 역량 인증: 대학 엠블럼 메달 */}
      <StepTitle n={3} x={142}>
        역량 인증
      </StepTitle>
      <g transform="translate(157 29)">
        <path d="M-6 8 L-9.5 20 L-5 18 L-2.6 22 L0.5 10 Z" fill="#009EDB" />
        <path d="M6 8 L9.5 20 L5 18 L2.6 22 L-0.5 10 Z" fill="#0D9488" />
        <circle r="12" fill="#B3A177" />
        <circle r="10.2" fill="#009EDB" />
        <circle r="10.2" fill="none" stroke="#fff" strokeWidth="0.5" />
        <image href="/assets/gnu-emblem-a-white.svg" x="-8.6" y="-8.6" width="17.2" height="17.2" />
      </g>
      <text x="157" y="56" textAnchor="middle" fontSize="3.6" fill="#5F6D74">
        디지털 배지 · 이수증
      </text>
    </svg>
  )
}

/** 안내 그림: 쌓인 블록과 X 말풍선 */
function HeroArt() {
  return (
    <svg viewBox="0 0 50 40" className="p-hero__art" aria-hidden>
      <g transform="translate(30 3)">
        <rect x="0" y="0" width="16" height="11" rx="5.5" fill="#fff" />
        <path d="M4 10.5 L3 14.5 L8 10.5Z" fill="#fff" />
        <text x="8" y="8.3" textAnchor="middle" fontSize="7.2" fontWeight="900" fill="#FFB800">
          X!
        </text>
      </g>
      <FlatBrick x={8} y={25} w={30} h={10} fill="#43525A" />
      <FlatBrick x={5} y={15} w={16} h={10} fill="#009EDB" />
      <FlatBrick x={22} y={15} w={16} h={10} fill="#0D9488" />
      <FlatBrick x={14} y={5} w={16} h={10} fill="#B3A177" />
    </svg>
  )
}

/** lead 문장에서 앞의 GNUBLOX와 강조 구절을 꾸민다 */
function Lead({ text, highlight }: { text: string; highlight: string }) {
  const head = text.startsWith('GNUBLOX') ? 'GNUBLOX' : ''
  const rest = text.slice(head.length)
  const i = rest.indexOf(highlight)
  const body: ReactNode =
    i < 0 ? (
      rest
    ) : (
      <>
        {rest.slice(0, i)}
        <em>{highlight}</em>
        {rest.slice(i + highlight.length)}
      </>
    )
  return (
    <p>
      {head && <b>{head}</b>}
      {body}
    </p>
  )
}

const CAREER_TINT = { 연구: '#EBF7FC', 취업: '#E6F5F3', 창업: '#F5F1E8' } as const
const CAREER_TINT_TEXT = { 연구: '#009EDB', 취업: '#0D9488', 창업: '#8C7A4F' } as const
const POINT_TINT = ['#EBF7FC', '#E6F5F3', '#F5F1E8']

/** p.3 GNUBLOX 교육과정의 이해 */
export function IntroPage({ meta }: { meta: PrintMeta }) {
  return (
    <section className="print-page p-section p-intro">
      <header className="p-section__head p-intro__head">
        <span>{meta.academicYear} GNUBLOX 교육과정</span>
        <h2>GNUBLOX 교육과정의 이해</h2>
      </header>

      <div className="p-hero">
        <div className="p-hero__q">{INTRO.question}</div>
        <Lead text={INTRO.lead} highlight={INTRO.highlight} />
        <HeroArt />
      </div>

      <div className="p-points">
        {INTRO.points.map((p, i) => (
          <div key={p.title} className="p-point">
            <div className="p-point__icon" style={{ background: POINT_TINT[i] }}>
              <PointIcon index={i} />
            </div>
            <span className="p-point__no" style={{ color: POINT_TINT[i] }}>
              {String(i + 1).padStart(2, '0')}
            </span>
            <b>{p.title}</b>
            <p>{p.body}</p>
          </div>
        ))}
      </div>

      <h3 className="p-brickhead">
        <i style={{ background: '#009EDB', color: '#009EDB' }} />
        모듈 조립에서 역량 인증까지
      </h3>
      <AssemblyDiagram />

      <h3 className="p-brickhead">
        <i style={{ background: '#0D9488', color: '#0D9488' }} />
        진로 맞춤형 모듈 구성
      </h3>
      <div className="p-tracks">
        {CAREER_TRACKS.map((t) => (
          <div key={t.career} className="p-track">
            <div className="p-track__top" style={{ background: CAREER_HEX[t.career] }}>
              <CareerIcon career={t.career} ring={CAREER_RING_ON_FILL[t.career]} />
              {t.title}
            </div>
            <div className="p-track__body">
              <p>{t.body}</p>
              <span style={{ background: CAREER_TINT[t.career], color: CAREER_TINT_TEXT[t.career] }}>
                모듈코드 예: {t.career}A, {t.career}B …
              </span>
            </div>
          </div>
        ))}
      </div>

      <h3 className="p-brickhead">
        <i style={{ background: '#B3A177', color: '#B3A177' }} />
        유연학사제도 연계
      </h3>
      <div className="p-flex">
        {FLEX_PROGRAMS.map((f, i) => (
          <div key={f.name}>
            <FlexIcon index={i} />
            <div>
              <b>{f.name}</b>
              <p>{f.body}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}
