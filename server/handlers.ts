/**
 * 입력자모드 API. Vercel Functions(api/*.ts)와 개발 서버(vite 미들웨어)가 같은 처리 함수를 쓴다.
 *
 *   POST   /api/editor/login   { code }                     → { token, session }
 *   GET    /api/curriculum                                   → 공개 중인 교육과정 (저장본이 없으면 내장 JSON)
 *   GET    /api/drafts                                       → 내가 볼 수 있는 초안 목록 (본부: 전체, 학과: 담당 학과)
 *   PUT    /api/drafts         { departments, note, ... }   → 초안 저장 (담당 학과만)
 *   DELETE /api/drafts?dept=ID                               → 초안 삭제 (본부 또는 담당 학과)
 *   POST   /api/publish        { deptIds, meta? }           → 초안을 공개본에 반영 (본부만)
 *   GET    /api/codes                                       → 학과 입력코드 목록 (본부만, 코드 원문 없음)
 *   POST   /api/codes          { label, depts }             → 학과 입력코드 발급 (본부만, 원문은 이때 한 번만 돌려준다)
 *   DELETE /api/codes?id=ID                                 → 학과 입력코드 폐기 (본부만)
 */
import type { CurriculumData, Department } from '../src/types/curriculum.js'
import { canEditDept, generateCode, hashCode, matchCode, SESSION_TTL_MS, signSession, verifyToken, type EditorCodeEntry, type EditorSession } from './auth.js'
import { checkDepartmentShape, mergeDepartments, stripDiagnostics } from './curriculum.js'
import type { Store } from './store.js'

export type Route = 'login' | 'curriculum' | 'drafts' | 'publish' | 'codes'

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

export interface DraftRecord {
  department: Department
  submittedBy: string
  submittedRole: EditorSession['role']
  submittedAt: string
  note: string
  sourceName?: string
  warnings?: number
}

export const PUBLISHED_KEY = 'published/curriculum.json'
export const CODES_KEY = 'codes/registry.json'

/** 본부가 입력 화면에서 발급한 학과 입력코드 (해시만 저장) */
export interface IssuedCode extends EditorCodeEntry {
  id: string
  createdAt: string
  createdBy: string
}

const issuedCodes = async (ctx: Ctx) => (await ctx.store.getJson<IssuedCode[]>(CODES_KEY).catch(() => null)) ?? []
const draftKey = (deptId: string) => `drafts/${deptId}.json`
const MAX_BODY = 2 * 1024 * 1024

const json = (status: number, body: unknown, headers: Record<string, string> = {}) =>
  Response.json(body, { status, headers: { 'cache-control': 'no-store', ...headers } })
const fail = (status: number, message: string) => json(status, { error: message })

async function readBody<T>(req: Request): Promise<T | Response> {
  const text = await req.text()
  if (text.length > MAX_BODY) return fail(413, '보낸 데이터가 너무 큽니다.')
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
  const all = [...ctx.codes, ...(await issuedCodes(ctx))]
  if (all.length === 0) return fail(503, '입력코드가 아직 설정되지 않았습니다. 관리자에게 문의해 주세요.')
  const entry = matchCode(all, String(body.code ?? ''))
  if (!entry) {
    const next = { count: (f && f.until > now ? f.count : 0) + 1, until: now + 10 * 60 * 1000 }
    failures.set(ip, next)
    await new Promise((r) => setTimeout(r, 400))
    return fail(401, '입력코드가 맞지 않습니다.')
  }
  failures.delete(ip)
  const session: EditorSession = { role: entry.role, label: entry.label, depts: entry.depts ?? [], exp: now + SESSION_TTL_MS }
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

async function drafts(req: Request, ctx: Ctx) {
  const session = sessionOf(req, ctx)
  if (!session) return fail(401, '입력자모드에 다시 들어와 주세요.')
  const url = new URL(req.url)

  if (req.method === 'GET') {
    const keys = await ctx.store.list('drafts/')
    const records = (await Promise.all(keys.map((k) => ctx.store.getJson<DraftRecord>(k)))).filter(
      (r): r is DraftRecord => !!r && canEditDept(session, r.department.id),
    )
    return json(200, { drafts: records })
  }

  if (ctx.configError) return fail(503, ctx.configError)

  if (req.method === 'PUT') {
    const body = await readBody<{ departments?: unknown[]; note?: string; sourceName?: string; warnings?: number }>(req)
    if (body instanceof Response) return body
    const list = Array.isArray(body.departments) ? body.departments : []
    if (list.length === 0) return fail(400, '저장할 학과가 없습니다.')
    for (const d of list) {
      const problem = checkDepartmentShape(d)
      if (problem) return fail(400, problem)
      if (!canEditDept(session, (d as Department).id)) return fail(403, `${(d as Department).name}은(는) 이 입력코드로 수정할 수 없습니다.`)
    }
    const at = (ctx.now?.() ?? new Date()).toISOString()
    const saved: string[] = []
    for (const d of list as Department[]) {
      const record: DraftRecord = {
        department: stripDiagnostics(d),
        submittedBy: session.label,
        submittedRole: session.role,
        submittedAt: at,
        note: String(body.note ?? '').slice(0, 1000),
        sourceName: body.sourceName ? String(body.sourceName).slice(0, 200) : undefined,
        warnings: typeof body.warnings === 'number' ? body.warnings : undefined,
      }
      await ctx.store.putJson(draftKey(d.id), record)
      saved.push(d.id)
    }
    return json(200, { saved })
  }

  if (req.method === 'DELETE') {
    const id = url.searchParams.get('dept') ?? ''
    if (!id || !canEditDept(session, id)) return fail(403, '이 초안을 삭제할 수 없습니다.')
    await ctx.store.del(draftKey(id))
    return json(200, { deleted: id })
  }

  return fail(405, '지원하지 않는 요청입니다.')
}

async function publish(req: Request, ctx: Ctx) {
  if (req.method !== 'POST') return fail(405, 'POST만 지원합니다.')
  const session = sessionOf(req, ctx)
  if (!session) return fail(401, '입력자모드에 다시 들어와 주세요.')
  if (session.role !== 'admin') return fail(403, '공개 반영은 본부 입력코드로만 할 수 있습니다.')
  if (ctx.configError) return fail(503, ctx.configError)
  const body = await readBody<{ deptIds?: string[]; meta?: { academicYear?: string; title?: string; publisher?: string } }>(req)
  if (body instanceof Response) return body
  const ids = Array.isArray(body.deptIds) ? body.deptIds.map(String) : []
  if (ids.length === 0) return fail(400, '공개할 학과를 고르세요.')
  const records: DraftRecord[] = []
  for (const id of ids) {
    const r = await ctx.store.getJson<DraftRecord>(draftKey(id))
    if (!r) return fail(404, `초안이 없습니다: ${id}`)
    records.push(r)
  }
  const now = ctx.now?.() ?? new Date()
  const current = (await ctx.store.getJson<CurriculumData>(PUBLISHED_KEY)) ?? ctx.fallback
  const meta = body.meta
    ? {
        academicYear: body.meta.academicYear?.slice(0, 50),
        title: body.meta.title?.slice(0, 100),
        publisher: body.meta.publisher?.slice(0, 100),
      }
    : {}
  const next = mergeDepartments(current, records.map((r) => r.department), meta, now)
  await ctx.store.putJson(`history/${now.toISOString().replace(/[:.]/g, '-')}.json`, {
    publishedBy: session.label,
    deptIds: ids,
    previous: current,
  })
  await ctx.store.putJson(PUBLISHED_KEY, next)
  for (const id of ids) await ctx.store.del(draftKey(id))
  return json(200, { published: ids, meta: next.meta })
}

async function codes(req: Request, ctx: Ctx) {
  const session = sessionOf(req, ctx)
  if (!session) return fail(401, '입력자모드에 다시 들어와 주세요.')
  if (session.role !== 'admin') return fail(403, '입력코드 관리는 본부 입력코드로만 할 수 있습니다.')
  const list = await issuedCodes(ctx)
  const view = (c: IssuedCode) => ({ id: c.id, label: c.label, depts: c.depts ?? [], createdAt: c.createdAt, createdBy: c.createdBy })

  if (req.method === 'GET') return json(200, { codes: list.map(view) })
  if (ctx.configError) return fail(503, ctx.configError)

  if (req.method === 'POST') {
    const body = await readBody<{ label?: string; depts?: string[] }>(req)
    if (body instanceof Response) return body
    const label = String(body.label ?? '').trim().slice(0, 50)
    const depts = Array.isArray(body.depts) ? [...new Set(body.depts.map(String))].slice(0, 20) : []
    if (!label || depts.length === 0) return fail(400, '이름과 담당 학과를 정해 주세요.')
    if (list.length >= 500) return fail(400, '입력코드가 너무 많습니다. 쓰지 않는 코드를 먼저 폐기해 주세요.')
    const code = generateCode()
    const entry: IssuedCode = {
      id: `c${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
      codeHash: hashCode(code),
      role: 'dept',
      label,
      depts,
      createdAt: (ctx.now?.() ?? new Date()).toISOString(),
      createdBy: session.label,
    }
    await ctx.store.putJson(CODES_KEY, [...list, entry])
    return json(200, { code, entry: view(entry) })
  }

  if (req.method === 'DELETE') {
    const id = new URL(req.url).searchParams.get('id') ?? ''
    if (!list.some((c) => c.id === id)) return fail(404, '입력코드를 찾지 못했습니다.')
    await ctx.store.putJson(CODES_KEY, list.filter((c) => c.id !== id))
    return json(200, { deleted: id })
  }
  return fail(405, '지원하지 않는 요청입니다.')
}

export async function handle(route: Route, req: Request, ctx: Ctx): Promise<Response> {
  try {
    if (route === 'curriculum') return await curriculum(req, ctx)
    if (route === 'login') {
      if (ctx.configError) return fail(503, ctx.configError)
      return await login(req, ctx)
    }
    if (route === 'drafts') return await drafts(req, ctx)
    if (route === 'codes') return await codes(req, ctx)
    return await publish(req, ctx)
  } catch (e) {
    console.error(e)
    return fail(500, '서버에서 처리하지 못했습니다. 잠시 뒤 다시 시도해 주세요.')
  }
}
