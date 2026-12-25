import path from 'node:path'
import express from 'express'
import helmet from 'helmet'
import { config } from './config.ts'
import { prisma } from './database/client.ts'
import type { SendMail } from './lib/mailer.ts'
import { requireAuth } from './middlewares/auth.ts'
import { demoReadOnly } from './middlewares/demo.ts'
import { apiNotFound, errorHandler } from './middlewares/errors.ts'
import { requireSameOrigin } from './middlewares/origin.ts'
import { apiLimiter } from './middlewares/rateLimit.ts'
import { authRoutes } from './modules/auth/auth.routes.ts'
import { categoryRoutes } from './modules/categories/categories.routes.ts'
import { collectionRoutes, publicCollectionRoutes } from './modules/collections/collections.routes.ts'
import { profileRoutes } from './modules/profile/profile.routes.ts'
import { resourceRoutes, tagRoutes } from './modules/resources/resources.routes.ts'

const DIST = path.resolve(import.meta.dirname, '../dist')

// PostgreSQL no admite el carácter nulo en columnas de texto.
const stripNull = (_key: string, value: unknown) => (typeof value === 'string' ? value.replaceAll('\0', '') : value)

type Options = { sendMail: SendMail; authLimit?: number; apiLimit?: number }

export function createApp({ sendMail, authLimit = 10, apiLimit = 300 }: Options) {
  const app = express()
  app.set('trust proxy', config.TRUST_PROXY)
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          // CodeMirror y React insertan estilos en línea; los scripts, nunca.
          styleSrc: ["'self'", "'unsafe-inline'"],
          imgSrc: ["'self'", 'data:'],
          fontSrc: ["'self'"],
          frameAncestors: ["'none'"],
          upgradeInsecureRequests: config.isHttps ? [] : null,
        },
      },
      strictTransportSecurity: config.isHttps,
      referrerPolicy: { policy: 'no-referrer' },
    }),
  )

  const api = express.Router()
  api.get('/health', async (_req, res) => {
    try {
      await prisma.$queryRaw`SELECT 1`
      res.json({ status: 'ok' })
    } catch {
      res.status(503).json({ status: 'error' })
    }
  })
  api.use(apiLimiter(apiLimit), requireSameOrigin, demoReadOnly, express.json({ limit: '1mb', reviver: stripNull }))
  api.use((_req, res, next) => {
    res.set('Cache-Control', 'no-store')
    next()
  })
  api.use('/auth', authRoutes(sendMail, authLimit))
  api.use('/me', requireAuth, profileRoutes(authLimit))
  api.use('/resources', requireAuth, resourceRoutes)
  api.use('/tags', requireAuth, tagRoutes)
  api.use('/categories', requireAuth, categoryRoutes)
  api.use('/collections', requireAuth, collectionRoutes)
  api.use('/public/collections', publicCollectionRoutes)
  api.use(apiNotFound)
  app.use('/api', api)

  // En desarrollo el frontend lo sirve Vite y esta carpeta puede no existir.
  app.use('/assets', express.static(path.join(DIST, 'assets'), { immutable: true, maxAge: '1y', fallthrough: false }))
  app.use(express.static(DIST))
  app.get('/{*path}', (req, res) => {
    // Los enlaces compartidos son para quien los recibe, no para los buscadores.
    if (req.path.startsWith('/c/')) res.set('X-Robots-Tag', 'noindex')
    res.sendFile(path.join(DIST, 'index.html'))
  })

  app.use(errorHandler)
  return app
}
