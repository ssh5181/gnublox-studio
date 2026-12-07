/** 입력자모드 API 클라이언트 (서버: server/handlers.ts) */
import type { CurriculumData, Department } from '../types/curriculum'

export type EditorRole = 'admin' | 'dept'

export interface EditorSession {
  role: EditorRole
  label: string
  depts: string[]
  exp: number
}

export interface DraftRecord {
  department: Department
  submittedBy: string
  submittedRole: EditorRole
  submittedAt: string
  note: string
  sourceName?: string
  warnings?: number
}

export interface IssuedCodeView {
  id: string
  label: string
  depts: string[]
  createdAt: string
  createdBy: string
}

export class ApiError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

async function call<T>(path: string, init: RequestInit & { token?: string } = {}): Promise<T> {
  const { token, ...rest } = init
  let res: Response
  try {
    res = await fetch(path, {
      ...rest,
      headers: {
        'content-type': 'application/json',
        ...(token ? { authorization: `Bearer ${token}` } : {}),
        ...rest.headers,
      },
    })
  } catch {
    throw new ApiError(0, '서버에 연결하지 못했습니다. 인터넷 연결을 확인해 주세요.')
  }
  const body = (await res.json().catch(() => ({}))) as T & { error?: string }
  if (!res.ok) throw new ApiError(res.status, body.error ?? `요청이 실패했습니다 (${res.status}).`)
  return body
}

export const editorApi = {
  login: (code: string) =>
    call<{ token: string; session: EditorSession }>('/api/editor/login', { method: 'POST', body: JSON.stringify({ code }) }),
  /** 공개 데이터. fresh=true면 CDN 캐시를 거치지 않는다 (공개 직후) */
  curriculum: (fresh = false) =>
    call<CurriculumData>(fresh ? `/api/curriculum?t=${Date.now()}` : '/api/curriculum', { cache: fresh ? 'no-store' : 'default' }),
  drafts: (token: string) => call<{ drafts: DraftRecord[] }>('/api/drafts', { token }),
  saveDrafts: (token: string, payload: { departments: Department[]; note: string; sourceName?: string; warnings?: number }) =>
    call<{ saved: string[] }>('/api/drafts', { method: 'PUT', token, body: JSON.stringify(payload) }),
  deleteDraft: (token: string, deptId: string) =>
    call<{ deleted: string }>(`/api/drafts?dept=${encodeURIComponent(deptId)}`, { method: 'DELETE', token }),
  codes: (token: string) => call<{ codes: IssuedCodeView[] }>('/api/codes', { token }),
  issueCode: (token: string, label: string, depts: string[]) =>
    call<{ code: string; entry: IssuedCodeView }>('/api/codes', { method: 'POST', token, body: JSON.stringify({ label, depts }) }),
  revokeCode: (token: string, id: string) =>
    call<{ deleted: string }>(`/api/codes?id=${encodeURIComponent(id)}`, { method: 'DELETE', token }),
  publish: (token: string, deptIds: string[], meta?: { academicYear: string; title: string; publisher: string }) =>
    call<{ published: string[] }>('/api/publish', { method: 'POST', token, body: JSON.stringify({ deptIds, meta }) }),
}
