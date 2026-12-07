/** 환경 변수로 API 실행 환경을 만든다 (Vercel Functions·개발 서버 공용) */
import fallbackJson from '../src/data/published-curriculum.json' with { type: 'json' }
import type { CurriculumData } from '../src/types/curriculum.js'
import { createHmac } from 'node:crypto'
import { hashCode, parseCodes, type EditorCodeEntry } from './auth.js'
import type { Ctx } from './handlers.js'
import { BlobStore, FileStore, MemoryStore, type Store } from './store.js'

const fallback = fallbackJson as unknown as CurriculumData

/** 개발 서버 전용 입력코드 (운영에서는 절대 쓰이지 않는다) */
export const DEV_CODES = { admin: 'ADMIN-DEV', dept: 'DEPT-DEV' }

let cached: Ctx | undefined

export function contextFromEnv(env: Record<string, string | undefined> = process.env): Ctx {
  if (cached) return cached
  const onVercel = !!env.VERCEL
  const isDev = !onVercel && env.NODE_ENV !== 'production'
  const problems: string[] = []

  let codes: EditorCodeEntry[] = []
  try {
    codes = parseCodes(env.EDITOR_CODES)
  } catch (e) {
    problems.push(e instanceof Error ? e.message : String(e))
  }
  // 본부 입력코드: Vercel 환경 변수 EDITOR_ADMIN_CODE (서버에서만 읽고 해시로 비교)
  if (env.EDITOR_ADMIN_CODE && env.EDITOR_ADMIN_CODE.trim().length >= 8) {
    codes.push({ codeHash: hashCode(env.EDITOR_ADMIN_CODE), role: 'admin', label: env.EDITOR_ADMIN_LABEL || '교육혁신처' })
  } else if (env.EDITOR_ADMIN_CODE) {
    problems.push('EDITOR_ADMIN_CODE는 8자 이상이어야 합니다.')
  }
  if (codes.length === 0 && isDev) {
    codes = [
      { codeHash: hashCode(DEV_CODES.admin), role: 'admin', label: '교육혁신처(개발)' },
      { codeHash: hashCode(DEV_CODES.dept), role: 'dept', label: '영어영문학부(개발)', depts: ['인문대학__영어영문학부_영어전공'] },
    ]
  }

  // 서명 키: EDITOR_SECRET이 있으면 그것을, 없으면 서버 전용 비밀값인 Blob 토큰에서 파생한다
  let secret = env.EDITOR_SECRET ?? ''
  if (secret.length < 32 && env.BLOB_READ_WRITE_TOKEN) {
    secret = createHmac('sha256', env.BLOB_READ_WRITE_TOKEN).update('gnublox-editor-session-v1').digest('hex')
  }
  if (secret.length < 32) {
    if (isDev) secret = 'dev-only-secret-dev-only-secret-0000'
    else problems.push('EDITOR_SECRET(32자 이상)이 설정되지 않았습니다.')
  }

  let store: Store
  if (env.BLOB_READ_WRITE_TOKEN) store = new BlobStore(env.BLOB_READ_WRITE_TOKEN)
  else if (onVercel) {
    store = new MemoryStore()
    problems.push('저장소(Vercel Blob)가 연결되지 않았습니다.')
  } else store = new FileStore(env.EDITOR_DATA_DIR ?? '.data')

  cached = {
    store,
    secret: secret || 'unset',
    // 설정이 불완전하면 로그인 자체를 막는다
    codes: problems.length && !isDev ? [] : codes,
    fallback,
    configError: problems.length ? `입력자모드 설정 확인 필요: ${problems.join(' ')}` : undefined,
  }
  return cached
}

export function resetContextCache() {
  cached = undefined
}
