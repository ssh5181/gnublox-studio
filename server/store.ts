/**
 * 저장소: 운영(Vercel)은 Vercel Blob(비공개), 개발·테스트는 로컬 파일 또는 메모리.
 * 키 구조
 *   published/curriculum.json   공개 중인 교육과정
 *   history/log.json            반영 이력 목록 (누가·언제·공문 번호·바뀐 학과)
 *   history/<시각>.json         반영 직전 공개본 스냅숏
 */
import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'

export interface Store {
  getJson<T>(key: string): Promise<T | null>
  putJson(key: string, value: unknown): Promise<void>
  list(prefix: string): Promise<string[]>
  del(key: string): Promise<void>
}

export class MemoryStore implements Store {
  private data = new Map<string, string>()
  async getJson<T>(key: string) {
    const v = this.data.get(key)
    return v ? (JSON.parse(v) as T) : null
  }
  async putJson(key: string, value: unknown) {
    this.data.set(key, JSON.stringify(value))
  }
  async list(prefix: string) {
    return [...this.data.keys()].filter((k) => k.startsWith(prefix)).sort()
  }
  async del(key: string) {
    this.data.delete(key)
  }
}

/** 파일 이름에 쓸 수 없는 문자를 피하려고 키를 인코딩해 저장한다 */
export class FileStore implements Store {
  private dir: string
  constructor(dir: string) {
    this.dir = dir
  }
  private path(key: string) {
    const [head, ...rest] = key.split('/')
    return join(this.dir, head, encodeURIComponent(rest.join('/')))
  }
  async getJson<T>(key: string) {
    try {
      return JSON.parse(await readFile(this.path(key), 'utf8')) as T
    } catch {
      return null
    }
  }
  async putJson(key: string, value: unknown) {
    const p = this.path(key)
    await mkdir(dirname(p), { recursive: true })
    await writeFile(p, JSON.stringify(value, null, 2))
  }
  async list(prefix: string) {
    const [head] = prefix.split('/')
    try {
      const names = await readdir(join(this.dir, head))
      return names.map((n) => `${head}/${decodeURIComponent(n)}`).filter((k) => k.startsWith(prefix)).sort()
    } catch {
      return []
    }
  }
  async del(key: string) {
    await rm(this.path(key), { force: true })
  }
}

export class BlobStore implements Store {
  private token: string
  constructor(token: string) {
    this.token = token
  }
  private async blob() {
    return import('@vercel/blob')
  }
  async getJson<T>(key: string) {
    const { get } = await this.blob()
    const res = await get(key, { access: 'private', token: this.token, useCache: false })
    if (!res || !res.stream) return null
    return JSON.parse(await new Response(res.stream).text()) as T
  }
  async putJson(key: string, value: unknown) {
    const { put } = await this.blob()
    await put(key, JSON.stringify(value), {
      access: 'private',
      token: this.token,
      contentType: 'application/json',
      addRandomSuffix: false,
      allowOverwrite: true,
      cacheControlMaxAge: 60,
    })
  }
  async list(prefix: string) {
    const { list } = await this.blob()
    const keys: string[] = []
    let cursor: string | undefined
    do {
      const page = await list({ prefix, cursor, token: this.token, limit: 1000 })
      keys.push(...page.blobs.map((b) => b.pathname))
      cursor = page.hasMore ? page.cursor : undefined
    } while (cursor)
    return keys.sort()
  }
  async del(key: string) {
    const { del } = await this.blob()
    await del(key, { token: this.token })
  }
}
