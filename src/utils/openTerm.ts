/** 모듈개설시기 해석·표기. 공개 화면에서도 쓰므로 xlsx에 의존하지 않는다 */
import type { OpenTerm } from '../types/curriculum'

/**
 * 모듈개설시기: '2026.1학기', '2026-1', '2026년 1학기', '2026학년도 2학기', '2026.2' → { year, semester }.
 * 해석 불가면 null
 */
export function parseOpenTerm(value: string): OpenTerm | null {
  const v = value.replace(/\s+/g, '')
  const m = v.match(/^(20\d{2})(?:학년도|년)?[.\-/]?([12])(?:학기)?$/)
  return m ? { year: Number(m[1]), semester: Number(m[2]) as 1 | 2 } : null
}

/** 양식 표기 '2026.1학기' */
export const formatOpenTermCell = (t: OpenTerm) => `${t.year}.${t.semester}학기`
/** 화면 표기 '2026학년도 1학기' */
export const formatOpenTerm = (t: OpenTerm) => `${t.year}학년도 ${t.semester}학기`
