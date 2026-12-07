import { contextFromEnv } from '../../server/env.js'
import { handle } from '../../server/handlers.js'

export default { fetch: (req: Request) => handle('login', req, contextFromEnv()) }
