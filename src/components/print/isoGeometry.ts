const COS = 0.8660254
const SIN = 0.5

export type IsoPt = readonly [number, number]

/** 아이소메트릭 투영: 블록 좌표 (x, y, z) → 화면 좌표. unit은 스터드 한 칸 크기 */
export function isoPoint(ox: number, oy: number, unit: number, x: number, y: number, z: number): IsoPt {
  return [ox + (x - y) * COS * unit, oy + (x + y) * SIN * unit - z * unit]
}
