/**
 * 입력자모드 API (본부 전용). Vercel Functions(api/*.ts)와 개발 서버(vite 미들웨어)가 같은 처리 함수를 쓴다.
 *
 *   POST /api/editor/login   { code }                                → { token, session }
 *   GET  /api/curriculum                                              → 공개 중인 교육과정 (저장본이 없으면 내장 JSON)
 *   POST /api/publish        { departments, meta?, record }          → 학과들을 공개본에 한 번에 반영하고 이력을 남긴다
 *   GET  /api/history                                                 → 반영 이력 (최신순)
 *
 * 학과 신청서식은 공문으로 본부에 접수되므로, 학과 입력코드·초안·승인 단계는 두지 않는다.
 * 본부가 여러 파일을 브라우저에서 한꺼번에 검증·수정한 뒤 정리된 데이터만 보낸다.
 */
import type { CurriculumData, Department } from '../src/types/curriculum.js'
import { describeDiff, diffDepartment } from '../src/utils/deptDiff.js'
import { matchCode, SESSION_TTL_MS, signSession, verifyToken, type EditorCodeEntry, type EditorSession } from './auth.js'
import { checkDepartmentShape, mergeDepartments, stripDiagnostics } from './curriculum.js'
import type { Store } from './store.js'

export type Route = 'login' | 'curriculum' | 'publish' | 'history'

export interface Ctx {
  store: Store
  secret: string
  codes: EditorCodeEntry[]
  /** 저장본이 없을 때 쓰는 내장 공개 데이터 */
  fallback: CurriculumData
  now?: () => Date
  /** 설정 오류가 있으면 쓰기 요청을 막고 이유를 알려 준다 */
  configError?: string
}

/** 반영 이력 한 건 */
export interface PublishLogEntry {
  id: string
  /** 반영 시각 (ISO) */
  at: string
  /** 반영한 담당자 (화면에서 적은 이름, 없으면 입력코드 이름) */
  by: string
  /** 로그인한 입력코드 이름 */
  account: string
  /** 공문 접수번호 (선택) */
  receiptNo?: string
  /** 공문 접수일 YYYY-MM-DD (선택) */
  receiptDate?: string
  note?: string
  departments: { id: string; name: string; college: string; change: string }[]
  /** 반영 직전 공개본 스냅숏 위치 */
  snapshotKey: string
}

export const PUBLISHED_KEY = 'published/curriculum.json'
export const HISTORY_LOG_KEY = 'history/log.json'
const MAX_LOG = 1000
const MAX_DEPTS = 400
/** Vercel Functions 요청 본문 한도(4.5MB)보다 조금 작게 */
const MAX_BODY = 4 * 1024 * 1024

const json = (status: number, body: unknown, headers: Record<string, string> = {}) =>
  Response.json(body, { status, headers: { 'cache-control': 'no-store', ...headers } })
const fail = (status: number, message: string) => json(status, { error: message })
const clip = (v: unknown, n: number) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, n) : undefined)

async function readBody<T>(req: Request): Promise<T | Response> {
  const text = await req.text()
  if (text.length > MAX_BODY) return fail(413, '보낸 데이터가 너무 큽니다. 학과를 나눠서 반영해 주세요.')
  try {
    return JSON.parse(text) as T
  } catch {
    return fail(400, '요청 형식이 올바르지 않습니다.')
  }
}

function sessionOf(req: Request, ctx: Ctx): EditorSession | null {
  const auth = req.headers.get('authorization') ?? ''
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : null
  return verifyToken(token, ctx.secret, (ctx.now?.() ?? new Date()).getTime())
}

/* 같은 인스턴스 안에서 입력코드 연속 실패를 늦춘다 (서버리스라 완전한 제한은 아님) */
const failures = new Map<string, { count: number; until: number }>()

async function login(req: Request, ctx: Ctx) {
  if (req.method !== 'POST') return fail(405, 'POST만 지원합니다.')
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local'
  const now = (ctx.now?.() ?? new Date()).getTime()
  const f = failures.get(ip)
  if (f && f.count >= 10 && f.until > now) return fail(429, '입력코드를 여러 번 틀렸습니다. 10분 뒤에 다시 시도해 주세요.')
  const body = await readBody<{ code?: string }>(req)
  if (body instanceof Response) return body
  if (ctx.codes.length === 0) return fail(503, '입력코드가 아직 설정되지 않았습니다. 관리자에게 문의해 주세요.')
  const entry = matchCode(ctx.codes, String(body.code ?? ''))
  if (!entry) {
    const next = { count: (f && f.until > now ? f.count : 0) + 1, until: now + 10 * 60 * 1000 }
    failures.set(ip, next)
    await new Promise((r) => setTimeout(r, 400))
    return fail(401, '입력코드가 맞지 않습니다.')
  }
  failures.delete(ip)
  const session: EditorSession = { role: 'admin', label: entry.label, exp: now + SESSION_TTL_MS }
  return json(200, { token: signSession(session, ctx.secret), session })
}

async function curriculum(req: Request, ctx: Ctx) {
  if (req.method !== 'GET') return fail(405, 'GET만 지원합니다.')
  const stored = await ctx.store.getJson<CurriculumData>(PUBLISHED_KEY).catch(() => null)
  return json(200, stored ?? ctx.fallback, {
    // 브라우저는 매번 새로 확인하고, Vercel CDN만 15초 캐시한다 (공개 반영 후 최대 15초 안에 모두에게 보인다)
    'cache-control': 'public, max-age=0, must-revalidate',
    'vercel-cdn-cache-control': 'max-age=15, stale-while-revalidate=45',
    'x-curriculum-source': stored ? 'store' : 'bundled',
  })
}

interface PublishBody {
  departments?: unknown[]
  meta?: { academicYear?: string; title?: string; publisher?: string }
  record?: { by?: string; receiptNo?: string; receiptDate?: string; note?: string }
}

async function publish(req: Request, ctx: Ctx) {
  if (req.method !== 'POST') return fail(405, 'POST만 지원합니다.')
  const session = sessionOf(req, ctx)
  if (!session) return fail(401, '입력자모드에 다시 들어와 주세요.')
  if (ctx.configError) return fail(503, ctx.configError)
  const body = await readBody<PublishBody>(req)
  if (body instanceof Response) return body
  const list = Array.isArray(body.departments) ? body.departments : []
  if (list.length === 0) return fail(400, '공개할 학과를 고르세요.')
  if (list.length > MAX_DEPTS) return fail(400, `한 번에 ${MAX_DEPTS}개 학과까지 반영할 수 있습니다.`)
  const seen = new Set<string>()
  for (const d of list) {
    const problem = checkDepartmentShape(d)
    if (problem) return fail(400, problem)
    const id = (d as Department).id
    if (seen.has(id)) return fail(400, `같은 학과가 두 번 들어 있습니다: ${(d as Department).name}`)
    seen.add(id)
  }
  const receiptDate = clip(body.record?.receiptDate, 10)
  if (receiptDate && !/^\d{4}-\d{2}-\d{2}$/.test(receiptDate)) return fail(400, '공문 접수일은 YYYY-MM-DD 형식이어야 합니다.')

  const departments = (list as Department[]).map(stripDiagnostics)
  const now = ctx.now?.() ?? new Date()
  const current = (await ctx.store.getJson<CurriculumData>(PUBLISHED_KEY)) ?? ctx.fallback
  const before = new Map(current.colleges.flatMap((c) => c.departments.map((d) => [d.id, d] as const)))
  const meta = body.meta
    ? { academicYear: clip(body.meta.academicYear, 50), title: clip(body.meta.title, 100), publisher: clip(body.meta.publisher, 100) }
    : {}
  const next = mergeDepartments(current, departments, meta, now)

  const stamp = now.toISOString().replace(/[:.]/g, '-')
  const entry: PublishLogEntry = {
    id: stamp,
    at: now.toISOString(),
    by: clip(body.record?.by, 50) ?? session.label,
    account: session.label,
    receiptNo: clip(body.record?.receiptNo, 100),
    receiptDate,
    note: clip(body.record?.note, 1000),
    departments: departments.map((d) => ({
      id: d.id,
      name: d.name,
      college: d.college,
      change: describeDiff(diffDepartment(before.get(d.id), d)),
    })),
    snapshotKey: `history/${stamp}.json`,
  }
  // 반영 직전 공개본을 먼저 보관하고, 공개본을 바꾼 뒤 이력 목록에 적는다
  await ctx.store.putJson(entry.snapshotKey, { entry, previous: current })
  await ctx.store.putJson(PUBLISHED_KEY, next)
  const log = (await ctx.store.getJson<PublishLogEntry[]>(HISTORY_LOG_KEY).catch(() => null)) ?? []
  await ctx.store.putJson(HISTORY_LOG_KEY, [entry, ...log].slice(0, MAX_LOG))
  return json(200, { entry, meta: next.meta })
}

async function history(req: Request, ctx: Ctx) {
  if (req.method !== 'GET') return fail(405, 'GET만 지원합니다.')
  const session = sessionOf(req, ctx)
  if (!session) return fail(401, '입력자모드에 다시 들어와 주세요.')
  const log = (await ctx.store.getJson<PublishLogEntry[]>(HISTORY_LOG_KEY).catch(() => null)) ?? []
  return json(200, { entries: log })
}

export async function handle(route: Route, req: Request, ctx: Ctx): Promise<Response> {
  try {
    if (route === 'curriculum') return await curriculum(req, ctx)
    if (route === 'login') {
      if (ctx.configError) return fail(503, ctx.configError)
      return await login(req, ctx)
    }
    if (route === 'history') return await history(req, ctx)
    return await publish(req, ctx)
  } catch (e) {
    console.error(e)
    return fail(500, '서버에서 처리하지 못했습니다. 잠시 뒤 다시 시도해 주세요.')
  }
}
