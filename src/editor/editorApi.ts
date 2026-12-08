/** 입력자모드 API 클라이언트 (서버: server/handlers.ts) */
import type { CurriculumData, Department } from '../types/curriculum'

export interface EditorSession {
  role: 'admin'
  label: string
  exp: number
}

/** 반영 이력 한 건 (서버: PublishLogEntry) */
export interface PublishLogEntry {
  id: string
  at: string
  by: string
  account: string
  receiptNo?: string
  receiptDate?: string
  note?: string
  departments: { id: string; name: string; college: string; change: string }[]
  snapshotKey: string
}

export interface PublishRecord {
  /** 반영 담당자 이름 */
  by?: string
  /** 공문 접수번호 */
  receiptNo?: string
  /** 공문 접수일 YYYY-MM-DD */
  receiptDate?: string
  note?: string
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
  /** 학과들을 공개본에 한 번에 반영 (본부 전용) */
  publish: (token: string, departments: Department[], meta: { academicYear: string; title: string; publisher: string }, record: PublishRecord) =>
    call<{ entry: PublishLogEntry }>('/api/publish', { method: 'POST', token, body: JSON.stringify({ departments, meta, record }) }),
  history: (token: string) => call<{ entries: PublishLogEntry[] }>('/api/history', { token }),
}
