import { describe, expect, it } from 'vitest'
import { publishedCurriculum } from '../src/data'
import type { CurriculumData, Department } from '../src/types/curriculum.js'
import { generateCode, hashCode, matchCode, signSession, verifyToken, type EditorCodeEntry } from './auth'
import { mergeDepartments } from './curriculum'
import { handle, PUBLISHED_KEY, type Ctx, type DraftRecord } from './handlers'
import { MemoryStore } from './store'

const DEPT_ID = '인문대학__영어영문학부_영어전공'
const codes: EditorCodeEntry[] = [
  { codeHash: hashCode('ADMIN-1234'), role: 'admin', label: '교육혁신처' },
  { codeHash: hashCode('DEPT-5678'), role: 'dept', label: '영어영문학부', depts: [DEPT_ID] },
]
const makeCtx = (): Ctx => ({ store: new MemoryStore(), secret: 'x'.repeat(40), codes, fallback: publishedCurriculum })

const req = (method: string, path: string, body?: unknown, token?: string) =>
  new Request(`http://localhost${path}`, {
    method,
    headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

async function login(ctx: Ctx, code: string) {
  const res = await handle('login', req('POST', '/api/editor/login', { code }), ctx)
  return { status: res.status, body: (await res.json()) as { token: string; session: { role: string } } }
}

const dept = publishedCurriculum.colleges[0].departments[0]
const edited: Department = { ...dept, modules: dept.modules.map((m, i) => (i === 0 ? { ...m, name: '수정된 모듈명' } : m)) }
const otherDept: Department = { ...dept, id: '공과대학__기계공학부', name: '기계공학부', college: '공과대학' }

describe('입력코드·토큰', () => {
  it('코드는 공백·하이픈·대소문자를 무시하고 해시로 비교한다', () => {
    expect(matchCode(codes, ' admin 1234 ')?.role).toBe('admin')
    expect(matchCode(codes, 'ADMIN-0000')).toBeNull()
    expect(matchCode(codes, '')).toBeNull()
  })
  it('토큰 위조·만료를 거부한다', () => {
    const t = signSession({ role: 'dept', label: 'a', depts: [], exp: 2000 }, 's'.repeat(40))
    expect(verifyToken(t, 's'.repeat(40), 1000)?.role).toBe('dept')
    expect(verifyToken(t, 's'.repeat(40), 3000)).toBeNull()
    expect(verifyToken(t, 'other'.repeat(10), 1000)).toBeNull()
    const [p, sig] = t.split('.')
    const forged = Buffer.from(Buffer.from(p, 'base64url').toString().replace('"dept"', '"admin"')).toString('base64url')
    expect(verifyToken(`${forged}.${sig}`, 's'.repeat(40), 1000)).toBeNull()
  })
  it('생성 코드는 12자리 3묶음이다', () => {
    expect(generateCode()).toMatch(/^[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/)
  })
})

describe('입력자모드 API', () => {
  it('틀린 코드는 401, 맞는 코드는 세션을 준다', async () => {
    const ctx = makeCtx()
    expect((await login(ctx, 'WRONG')).status).toBe(401)
    const ok = await login(ctx, 'dept-5678')
    expect(ok.status).toBe(200)
    expect(ok.body.session.role).toBe('dept')
  })

  it('공개 데이터: 저장본이 없으면 내장 JSON', async () => {
    const ctx = makeCtx()
    const res = await handle('curriculum', req('GET', '/api/curriculum'), ctx)
    expect(res.headers.get('x-curriculum-source')).toBe('bundled')
    expect(((await res.json()) as CurriculumData).colleges.length).toBe(publishedCurriculum.colleges.length)
  })

  it('학과 코드는 담당 학과만 초안 저장, 공개는 못 한다', async () => {
    const ctx = makeCtx()
    const { body } = await login(ctx, 'DEPT-5678')
    expect((await handle('drafts', req('PUT', '/api/drafts', { departments: [edited] }), ctx)).status).toBe(401)
    expect((await handle('drafts', req('PUT', '/api/drafts', { departments: [otherDept] }, body.token), ctx)).status).toBe(403)
    expect((await handle('drafts', req('PUT', '/api/drafts', { departments: [{ id: 'x' }] }, body.token), ctx)).status).toBe(400)
    const put = await handle('drafts', req('PUT', '/api/drafts', { departments: [edited], note: '모듈명 수정' }, body.token), ctx)
    expect(put.status).toBe(200)
    const list = (await (await handle('drafts', req('GET', '/api/drafts', undefined, body.token), ctx)).json()) as { drafts: DraftRecord[] }
    expect(list.drafts).toHaveLength(1)
    expect(list.drafts[0]).toMatchObject({ submittedBy: '영어영문학부', note: '모듈명 수정' })
    expect((await handle('publish', req('POST', '/api/publish', { deptIds: [DEPT_ID] }, body.token), ctx)).status).toBe(403)
  })

  it('본부가 공개하면 공개본이 바뀌고 초안은 지워지며 이력이 남는다', async () => {
    const ctx = makeCtx()
    const deptLogin = await login(ctx, 'DEPT-5678')
    await handle('drafts', req('PUT', '/api/drafts', { departments: [edited] }, deptLogin.body.token), ctx)
    const admin = await login(ctx, 'ADMIN-1234')
    const res = await handle('publish', req('POST', '/api/publish', { deptIds: [DEPT_ID], meta: { academicYear: '2028학년도' } }, admin.body.token), ctx)
    expect(res.status).toBe(200)
    const pub = await ctx.store.getJson<CurriculumData>(PUBLISHED_KEY)
    expect(pub?.meta.academicYear).toBe('2028학년도')
    expect(pub?.colleges[0].departments[0].modules[0].name).toBe('수정된 모듈명')
    expect(await ctx.store.list('drafts/')).toEqual([])
    expect((await ctx.store.list('history/')).length).toBe(1)
    const cur = await handle('curriculum', req('GET', '/api/curriculum'), ctx)
    expect(cur.headers.get('x-curriculum-source')).toBe('store')
  })

  it('설정 오류가 있으면 쓰기를 막는다', async () => {
    const base = makeCtx()
    const { body } = await login(base, 'ADMIN-1234')
    const ctx = { ...base, configError: '저장소 없음' }
    expect((await login(ctx, 'ADMIN-1234')).status).toBe(503)
    expect((await handle('drafts', req('PUT', '/api/drafts', { departments: [edited] }, body.token), ctx)).status).toBe(503)
  })
})

describe('mergeDepartments', () => {
  it('같은 ID는 교체, 새 학과·대학은 추가한다', () => {
    const merged = mergeDepartments(publishedCurriculum, [edited, otherDept])
    expect(merged.colleges.map((c) => c.name)).toEqual(['인문대학', '공과대학'])
    expect(merged.colleges[0].departments).toHaveLength(1)
    expect(merged.colleges[0].departments[0].modules[0].name).toBe('수정된 모듈명')
  })
})

describe('학과 입력코드 발급', () => {
  it('본부가 발급한 코드로 학과가 로그인하고, 폐기하면 막힌다', async () => {
    const ctx = makeCtx()
    const admin = await login(ctx, 'ADMIN-1234')
    const dept = await login(ctx, 'DEPT-5678')
    expect((await handle('codes', req('POST', '/api/codes', { label: 'x', depts: [DEPT_ID] }, dept.body.token), ctx)).status).toBe(403)
    const res = await handle('codes', req('POST', '/api/codes', { label: '영문 조교', depts: [DEPT_ID] }, admin.body.token), ctx)
    const { code, entry } = (await res.json()) as { code: string; entry: { id: string } }
    const list = (await (await handle('codes', req('GET', '/api/codes', undefined, admin.body.token), ctx)).json()) as { codes: object[] }
    expect(JSON.stringify(list)).not.toContain(code)
    expect(JSON.stringify(list)).not.toContain('codeHash')
    const issued = await login(ctx, code)
    expect(issued.status).toBe(200)
    expect(issued.body.session).toMatchObject({ role: 'dept', label: '영문 조교' })
    await handle('codes', req('DELETE', `/api/codes?id=${entry.id}`, undefined, admin.body.token), ctx)
    expect((await login(ctx, code)).status).toBe(401)
  })
})

describe('EDITOR_ADMIN_CODE', () => {
  it('환경 변수의 본부 코드로 로그인한다', async () => {
    const { contextFromEnv } = await import('./env.ts')
    const ctx = contextFromEnv({ EDITOR_ADMIN_CODE: 'my-admin-code-1', EDITOR_SECRET: 'x'.repeat(32) })
    const ok = await handle('login', req('POST', '/api/editor/login', { code: 'MY ADMIN CODE 1' }), { ...ctx, store: new MemoryStore() })
    expect(ok.status).toBe(200)
  })
})
