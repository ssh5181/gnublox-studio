/**
 * 입력자모드 인증: 본부(교육혁신처) 입력코드 확인과 서명 토큰.
 * 입력코드는 서버 환경 변수(EDITOR_ADMIN_CODE, EDITOR_CODES)에만 있고 서버도 해시(SHA-256)로만 비교한다.
 * 학과는 입력자모드를 쓰지 않는다 (신청서식은 공문으로 본부에 접수되고, 본부가 일괄 업로드한다).
 */
import { createHash, createHmac, randomInt, timingSafeEqual } from 'node:crypto'

/** 입력자모드는 본부 전용이다. (예전 학과 코드 토큰은 role이 달라 거부된다) */
export type EditorRole = 'admin'

/** EDITOR_CODES 항목 (본부 담당자별 코드) */
export interface EditorCodeEntry {
  codeHash: string
  role: EditorRole
  /** 화면에 보일 이름 (예: 교육혁신처) */
  label: string
}

export interface EditorSession {
  role: EditorRole
  label: string
  /** 만료 시각 (ms) */
  exp: number
}

export const SESSION_TTL_MS = 8 * 60 * 60 * 1000

/** 입력코드 정규화: 앞뒤 공백·하이픈·대소문자 차이를 무시한다 */
export const normalizeCode = (code: string) => code.trim().replace(/[\s-]/g, '').toUpperCase()

export const hashCode = (code: string) => createHash('sha256').update(normalizeCode(code)).digest('hex')

export function parseCodes(raw: string | undefined): EditorCodeEntry[] {
  if (!raw) return []
  const list = JSON.parse(raw) as unknown
  if (!Array.isArray(list)) throw new Error('EDITOR_CODES는 JSON 배열이어야 합니다.')
  return list.map((e, i) => {
    const entry = e as Partial<EditorCodeEntry>
    if (typeof entry.codeHash !== 'string' || !/^[0-9a-f]{64}$/.test(entry.codeHash)) {
      throw new Error(`EDITOR_CODES[${i}].codeHash가 올바르지 않습니다.`)
    }
    if (entry.role !== undefined && entry.role !== 'admin') throw new Error(`EDITOR_CODES[${i}]: 입력코드는 본부(admin)용만 쓸 수 있습니다.`)
    return { codeHash: entry.codeHash, role: 'admin' as const, label: String(entry.label ?? '교육혁신처') }
  })
}

export function matchCode(entries: EditorCodeEntry[], code: string): EditorCodeEntry | null {
  if (!normalizeCode(code)) return null
  const given = Buffer.from(hashCode(code), 'hex')
  let found: EditorCodeEntry | null = null
  // 모든 항목을 끝까지 비교해 응답 시간으로 정보가 새지 않게 한다
  for (const e of entries) {
    if (timingSafeEqual(given, Buffer.from(e.codeHash, 'hex')) && !found) found = e
  }
  return found
}

const b64url = (buf: Buffer | string) => Buffer.from(buf).toString('base64url')

export function signSession(session: EditorSession, secret: string): string {
  const payload = b64url(JSON.stringify(session))
  const sig = createHmac('sha256', secret).update(payload).digest('base64url')
  return `${payload}.${sig}`
}

export function verifyToken(token: string | null | undefined, secret: string, now = Date.now()): EditorSession | null {
  if (!token) return null
  const [payload, sig] = token.split('.')
  if (!payload || !sig) return null
  const expected = createHmac('sha256', secret).update(payload).digest()
  const given = Buffer.from(sig, 'base64url')
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null
  try {
    const session = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as EditorSession
    return session.role === 'admin' && session.exp > now ? session : null
  } catch {
    return null
  }
}

/** 사람이 옮겨 적기 쉬운 입력코드 (헷갈리는 0/O/1/I 제외): 예) GX7K-M3PQ-W9TD */
export function generateCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  const groups = Array.from({ length: 3 }, () => Array.from({ length: 4 }, () => alphabet[randomInt(alphabet.length)]).join(''))
  return groups.join('-')
}
