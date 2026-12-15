import { GNULogo } from '../common/GNULogo'
import { COVER, GUIDEBOOK_EN_SUBTITLE } from '../../content/guidebook'
import { JINU_ASPECT, JINU_SRC } from '../common/jinuAssets'
import { IsoBrick } from './IsoBrick'
import { isoPoint } from './isoGeometry'
import { CareerIcon } from './PrintIcons'
import { CAREER_HEX, CAREER_RING_ON_FILL } from './printColors'
import type { PrintMeta } from './printTypes'

/** 표지 블록 3단 (아래부터 흰색 4×2 · 틸 3×2 · 골드 2×2) */
const UNIT = 15
const OX = 132
const OY = 142
const H = 1.2
const JINU_W = 56
const JINU_X = 50
const JINU_Y = 128

function CoverArt() {
  const shadow = [
    [0, 0],
    [4, 0],
    [4, 2],
    [0, 2],
  ].map(([x, y]) => isoPoint(OX + 3, OY + 4, UNIT, x, y, 0))
  const [tealX, tealY] = isoPoint(OX, OY, UNIT, 0.5, 0, 0)
  const [goldX, goldY] = isoPoint(OX, OY, UNIT, 1.2, 0, 0)
  return (
    <svg className="p-cover__art" viewBox="0 0 210 200" aria-hidden>
      {/* 대학 엠블럼 워터마크: 투명도 대신 배경보다 조금 밝은 단색 (PDF·미리캔버스 호환) */}
      <image href="/assets/gnu-emblem-a-watermark.svg" x="118" y="-22" width="124" height="124" />
      <polygon points="210,112 210,200 70,200" fill="#0A9AD4" />
      <polygon points={shadow.map(([a, b]) => `${a},${b}`).join(' ')} fill="#0083B8" />
      <IsoBrick ox={OX} oy={OY} unit={UNIT} length={4} width={2} height={H} colors={{ top: '#FFFFFF', left: '#DCEEF7', right: '#B5DCEF', stud: '#C9E5F3' }} />
      <IsoBrick ox={tealX} oy={tealY} unit={UNIT} length={3} width={2} height={H} z0={H} colors={{ top: '#3FB3A9', left: '#0D9488', right: '#0A776D', stud: '#0B8378' }} />
      {/* 지누(인사): 블록 탑 왼쪽에서 맞이한다 */}
      <image href={JINU_SRC.hello} x={JINU_X} y={JINU_Y} width={JINU_W} height={JINU_W / JINU_ASPECT.hello} />
      <IsoBrick ox={goldX} oy={goldY} unit={UNIT} length={2} width={2} height={H} z0={2 * H} colors={{ top: '#D6C8A2', left: '#B3A177', right: '#97865B', stud: '#A8966A' }} />
    </svg>
  )
}

/** "GNUBLOX 교육과정 가이드북" → 첫 단어 다음에서 줄바꿈 */
function splitTitle(title: string) {
  const i = title.indexOf(' ')
  return i > 0 ? [title.slice(0, i), title.slice(i + 1)] : [title]
}

/** p.1 표지: 여백 없는 A4 전면(named page `cover`) */
export function CoverPage({ meta }: { meta: PrintMeta }) {
  const lines = splitTitle(meta.title)
  return (
    <section className="print-page p-cover">
      <div className="p-cover__band">
        <CoverArt />
        <div className="p-cover__titles">
          <div className="p-cover__year">{meta.academicYear}</div>
          <h1 className="p-cover__title">
            {lines.map((l, i) => (
              <span key={i}>{l}</span>
            ))}
          </h1>
          <div className="p-cover__sub">{COVER.subtitle}</div>
          <div className="p-cover__en">{GUIDEBOOK_EN_SUBTITLE}</div>
        </div>
      </div>

      <div className="p-cover__body">
        <p className="p-cover__tagline">
          {COVER.tagline}
          <br />
          <b>{COVER.taglineStrong}</b>
        </p>
        <ul className="p-cover__careers">
          {COVER.careers.map((c) => (
            <li key={c.career} style={{ background: CAREER_HEX[c.career] }}>
              <CareerIcon career={c.career} ring={CAREER_RING_ON_FILL[c.career]} />
              <div>
                <b>{c.career}</b>
                <span>
                  {c.en} · {c.note}
                </span>
              </div>
            </li>
          ))}
        </ul>
      </div>

      <footer className="p-cover__footer">
        <GNULogo variant="signature" className="p-cover__signature" />
        <span className="p-cover__divider" aria-hidden />
        <img className="p-cover__nudp" src="/assets/nudp-logo.svg" alt="국립대학육성사업" />
        <div className="p-cover__publisher">
          {meta.publisher}
          <span>{COVER.funding}</span>
        </div>
      </footer>
    </section>
  )
}
