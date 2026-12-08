import { describe, expect, it } from 'vitest'
import { publishedCurriculum } from '../src/data'
import type { CurriculumData, Department } from '../src/types/curriculum.js'
import { generateCode, hashCode, matchCode, parseCodes, signSession, verifyToken, type EditorCodeEntry } from './auth'
import { mergeDepartments } from './curriculum'
import { handle, HISTORY_LOG_KEY, PUBLISHED_KEY, type Ctx, type PublishLogEntry } from './handlers'
import { MemoryStore } from './store'

const codes: EditorCodeEntry[] = [{ codeHash: hashCode('ADMIN-1234'), role: 'admin', label: '교육혁신처' }]
const makeCtx = (): Ctx => ({ store: new MemoryStore(), secret: 'x'.repeat(40), codes, fallback: publishedCurriculum })

const req = (method: string, path: string, body?: unknown, token?: string) =>
  new Request(`http://localhost${path}`, {
    method,
    headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

async function login(ctx: Ctx, code: string) {
  const res = await handle('login', req('POST', '/api/editor/login', { code }), ctx)
  return { status: res.status, body: (await res.json()) as { token: string; session: { role: string; label: string } } }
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
    const t = signSession({ role: 'admin', label: 'a', exp: 2000 }, 's'.repeat(40))
    expect(verifyToken(t, 's'.repeat(40), 1000)?.role).toBe('admin')
    expect(verifyToken(t, 's'.repeat(40), 3000)).toBeNull()
    expect(verifyToken(t, 'other'.repeat(10), 1000)).toBeNull()
  })
  it('예전 학과 코드로 받은 토큰은 서명이 맞아도 거부한다', () => {
    const old = signSession({ role: 'dept', label: '영문', exp: 2000 } as never, 's'.repeat(40))
    expect(verifyToken(old, 's'.repeat(40), 1000)).toBeNull()
  })
  it('EDITOR_CODES에 학과(dept) 항목이 있으면 설정 오류로 본다', () => {
    expect(() => parseCodes(JSON.stringify([{ codeHash: hashCode('x'), role: 'dept', label: 'a' }]))).toThrow()
    expect(parseCodes(JSON.stringify([{ codeHash: hashCode('x'), label: 'a' }]))[0].role).toBe('admin')
  })
  it('생성 코드는 12자리 3묶음이다', () => {
    expect(generateCode()).toMatch(/^[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/)
  })
})

describe('입력자모드 API (본부 전용)', () => {
  it('틀린 코드는 401, 맞는 코드는 세션을 준다', async () => {
    const ctx = makeCtx()
    expect((await login(ctx, 'WRONG')).status).toBe(401)
    const ok = await login(ctx, 'admin-1234')
    expect(ok.status).toBe(200)
    expect(ok.body.session).toMatchObject({ role: 'admin', label: '교육혁신처' })
  })

  it('공개 데이터: 저장본이 없으면 내장 JSON', async () => {
    const ctx = makeCtx()
    const res = await handle('curriculum', req('GET', '/api/curriculum'), ctx)
    expect(res.headers.get('x-curriculum-source')).toBe('bundled')
    expect(((await res.json()) as CurriculumData).colleges.length).toBe(publishedCurriculum.colleges.length)
  })

  it('로그인 없이는 공개 반영·이력 조회를 못 한다', async () => {
    const ctx = makeCtx()
    expect((await handle('publish', req('POST', '/api/publish', { departments: [edited] }), ctx)).status).toBe(401)
    expect((await handle('history', req('GET', '/api/history'), ctx)).status).toBe(401)
  })

  it('잘못된 학과 데이터·중복·날짜 형식을 거부한다', async () => {
    const ctx = makeCtx()
    const { body } = await login(ctx, 'ADMIN-1234')
    const post = (b: unknown) => handle('publish', req('POST', '/api/publish', b, body.token), ctx)
    expect((await post({ departments: [] })).status).toBe(400)
    expect((await post({ departments: [{ id: 'x' }] })).status).toBe(400)
    expect((await post({ departments: [edited, edited] })).status).toBe(400)
    expect((await post({ departments: [edited], record: { receiptDate: '12/07' } })).status).toBe(400)
    expect(await ctx.store.getJson(PUBLISHED_KEY)).toBeNull()
  })

  it('여러 학과를 한 번에 공개하고, 공문 번호와 바뀐 학과를 이력에 남긴다', async () => {
    const ctx = { ...makeCtx(), now: () => new Date('2026-12-08T01:00:00Z') }
    const { body } = await login(ctx, 'ADMIN-1234')
    const res = await handle(
      'publish',
      req(
        'POST',
        '/api/publish',
        {
          departments: [{ ...edited, modules: edited.modules.map((m) => ({ ...m, courses: m.courses.map((c) => ({ ...c, rowNumber: 3 })) })) }, otherDept],
          meta: { academicYear: '2028학년도' },
          record: { by: '홍길동', receiptNo: '교육혁신처-1234', receiptDate: '2026-12-05', note: '1차 접수분' },
        },
        body.token,
      ),
      ctx,
    )
    expect(res.status).toBe(200)
    const pub = await ctx.store.getJson<CurriculumData>(PUBLISHED_KEY)
    expect(pub?.meta.academicYear).toBe('2028학년도')
    expect(pub?.colleges.map((c) => c.name)).toEqual(['인문대학', '공과대학'])
    expect(pub?.colleges[0].departments[0].modules[0].name).toBe('수정된 모듈명')
    expect(JSON.stringify(pub)).not.toContain('rowNumber')

    const hist = (await (await handle('history', req('GET', '/api/history', undefined, body.token), ctx)).json()) as { entries: PublishLogEntry[] }
    expect(hist.entries).toHaveLength(1)
    const e = hist.entries[0]
    expect(e).toMatchObject({ by: '홍길동', account: '교육혁신처', receiptNo: '교육혁신처-1234', receiptDate: '2026-12-05', note: '1차 접수분' })
    expect(e.departments.map((d) => d.change)).toEqual([`모듈 변경 ${dept.modules[0].code}`, '새 학과'])
    const snap = await ctx.store.getJson<{ previous: CurriculumData }>(e.snapshotKey)
    expect(snap?.previous.colleges).toHaveLength(publishedCurriculum.colleges.length)

    const cur = await handle('curriculum', req('GET', '/api/curriculum'), ctx)
    expect(cur.headers.get('x-curriculum-source')).toBe('store')
  })

  it('이력은 최신순으로 쌓인다', async () => {
    let t = Date.parse('2026-12-08T01:00:00Z')
    const ctx = { ...makeCtx(), now: () => new Date((t += 1000)) }
    const { body } = await login(ctx, 'ADMIN-1234')
    await handle('publish', req('POST', '/api/publish', { departments: [edited] }, body.token), ctx)
    await handle('publish', req('POST', '/api/publish', { departments: [otherDept] }, body.token), ctx)
    const log = await ctx.store.getJson<PublishLogEntry[]>(HISTORY_LOG_KEY)
    expect(log?.map((e) => e.departments[0].name)).toEqual(['기계공학부', dept.name])
    expect(log?.[1].by).toBe('교육혁신처')
  })

  it('설정 오류가 있으면 쓰기를 막는다', async () => {
    const base = makeCtx()
    const { body } = await login(base, 'ADMIN-1234')
    const ctx = { ...base, configError: '저장소 없음' }
    expect((await login(ctx, 'ADMIN-1234')).status).toBe(503)
    expect((await handle('publish', req('POST', '/api/publish', { departments: [edited] }, body.token), ctx)).status).toBe(503)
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

describe('EDITOR_ADMIN_CODE', () => {
  it('환경 변수의 본부 코드로 로그인한다', async () => {
    const { contextFromEnv, resetContextCache } = await import('./env.ts')
    resetContextCache()
    const ctx = contextFromEnv({ EDITOR_ADMIN_CODE: 'my-admin-code-1', EDITOR_SECRET: 'x'.repeat(32) })
    const ok = await handle('login', req('POST', '/api/editor/login', { code: 'MY ADMIN CODE 1' }), { ...ctx, store: new MemoryStore() })
    expect(ok.status).toBe(200)
  })
})
