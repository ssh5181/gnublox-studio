/**
 * 아이소메트릭 블록(스터드가 있는 조립 블록) SVG.
 * 표지 그래픽용. 미리캔버스 PDF 가져오기와 인쇄에서 깨지지 않도록 투명도 없이 단색 면만 쓴다.
 */

import { isoPoint, type IsoPt } from './isoGeometry'

export interface BrickColors {
  top: string
  left: string
  right: string
  /** 스터드 옆면 */
  stud: string
}

interface Props {
  /** 블록 바닥 뒤쪽 꼭짓점의 화면 좌표 */
  ox: number
  oy: number
  /** 스터드 한 칸 크기 */
  unit: number
  /** 가로·세로 스터드 수 */
  length: number
  width: number
  /** 블록 높이 (unit 배수) */
  height?: number
  /** 바닥 높이 (unit 배수). 다른 블록 위에 쌓을 때 아래 블록 높이를 준다 */
  z0?: number
  colors: BrickColors
}

const pts = (list: IsoPt[]) => list.map(([a, b]) => `${a.toFixed(2)},${b.toFixed(2)}`).join(' ')

export function IsoBrick({ ox, oy, unit, length: L, width: W, height: H = 1.2, z0 = 0, colors }: Props) {
  const p = (x: number, y: number, z: number) => isoPoint(ox, oy, unit, x, y, z + z0)
  const r = 0.3
  const studH = 0.2
  const rx = r * unit * 1.2247
  const ry = r * unit * 0.7071
  const studs: IsoPt[] = []
  for (let i = 0; i < L; i++) for (let j = 0; j < W; j++) studs.push([i + 0.5, j + 0.5])
  studs.sort((a, b) => a[0] + a[1] - (b[0] + b[1]))

  return (
    <g>
      <polygon points={pts([p(0, W, 0), p(L, W, 0), p(L, W, H), p(0, W, H)])} fill={colors.left} />
      <polygon points={pts([p(L, 0, 0), p(L, W, 0), p(L, W, H), p(L, 0, H)])} fill={colors.right} />
      <polygon points={pts([p(0, 0, H), p(L, 0, H), p(L, W, H), p(0, W, H)])} fill={colors.top} />
      {studs.map(([cx, cy]) => {
        const [bx, by] = p(cx, cy, H)
        const [tx, ty] = p(cx, cy, H + studH)
        return (
          <g key={`${cx}-${cy}`}>
            <path
              d={`M${(bx - rx).toFixed(2)},${by.toFixed(2)} A${rx.toFixed(2)},${ry.toFixed(2)} 0 0 0 ${(bx + rx).toFixed(2)},${by.toFixed(2)} L${(tx + rx).toFixed(2)},${ty.toFixed(2)} L${(tx - rx).toFixed(2)},${ty.toFixed(2)} Z`}
              fill={colors.stud}
            />
            <ellipse cx={tx.toFixed(2)} cy={ty.toFixed(2)} rx={rx.toFixed(2)} ry={ry.toFixed(2)} fill={colors.top} />
          </g>
        )
      })}
    </g>
  )
}
