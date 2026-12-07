/**
 * 개발 서버·미리보기 서버에서 /api/* 를 처리하는 Vite 플러그인.
 * 운영에서는 같은 처리 함수를 Vercel Functions(api/*.ts)가 실행한다.
 * 개발용 저장소는 .data/ 폴더이고, 입력코드는 ADMIN-DEV / DEPT-DEV 이다 (EDITOR_CODES가 없을 때).
 */
import type { IncomingMessage, ServerResponse } from 'node:http'
import type { Plugin, ViteDevServer } from 'vite'
import type { Route } from './handlers.js'

const ROUTES: Record<string, Route> = {
  '/api/editor/login': 'login',
  '/api/curriculum': 'curriculum',
  '/api/drafts': 'drafts',
  '/api/publish': 'publish',
  '/api/codes': 'codes',
}

type Load = () => Promise<{ handle: typeof import('./handlers.js').handle; contextFromEnv: typeof import('./env.js').contextFromEnv }>

function middleware(load: Load) {
  return async (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    const url = req.url ?? '/'
    const route = ROUTES[url.split('?')[0]]
    if (!route) return next()
    const chunks: Buffer[] = []
    for await (const c of req) chunks.push(c as Buffer)
    const headers = new Headers()
    for (const [k, v] of Object.entries(req.headers)) if (typeof v === 'string') headers.set(k, v)
    const method = req.method ?? 'GET'
    const request = new Request(`http://localhost${url}`, {
      method,
      headers,
      body: method === 'GET' || method === 'HEAD' ? undefined : Buffer.concat(chunks),
    })
    const { handle, contextFromEnv } = await load()
    const response = await handle(route, request, contextFromEnv())
    res.statusCode = response.status
    response.headers.forEach((v, k) => res.setHeader(k, v))
    res.end(Buffer.from(await response.arrayBuffer()))
  }
}

export function editorApiPlugin(): Plugin {
  return {
    name: 'gnublox-editor-api',
    configureServer(server: ViteDevServer) {
      const load: Load = async () => ({
        handle: (await server.ssrLoadModule('/server/handlers.ts')).handle,
        contextFromEnv: (await server.ssrLoadModule('/server/env.ts')).contextFromEnv,
      })
      server.middlewares.use(middleware(load))
    },
    configurePreviewServer(server) {
      // vite preview: 빌드 결과를 확인할 때도 같은 API를 쓴다
      const load: Load = async () => ({
        handle: (await import('./handlers.js')).handle,
        contextFromEnv: (await import('./env.js')).contextFromEnv,
      })
      server.middlewares.use(middleware(load))
    },
  }
}
