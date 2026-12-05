import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import cors from 'cors'
import express from 'express'
import { ExpressAuth } from '@auth/express'
import { authConfig } from './auth.js'
import { errorHandler } from './middleware/error-handler.js'
import authRouter from './routes/auth.routes.js'
import taskRouter from './routes/task.routes.js'
import categoryRouter from './routes/category.routes.js'
import helmet from 'helmet'
import { rateLimit } from 'express-rate-limit'

const clientUrl = process.env.CLIENT_URL ?? 'http://localhost:5173'

const clientDistPath = fileURLToPath(
  new URL('../../client/dist', import.meta.url),
)

const signInLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many sign-in attempts. Try again later.' },
})

const registrationLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many registration attempts. Try again later.' },
})

export const app = express()
app.set('trust proxy', 1)

app.use(
  helmet({
    strictTransportSecurity:
      process.env.NODE_ENV === 'production' ? undefined : false,
  }),
)

app.use(cors({ origin: clientUrl, credentials: true }))

app.use('/auth/callback/credentials', signInLimiter)

// Mount Auth.js before the JSON body parser.
app.use('/auth/*', ExpressAuth(authConfig))
app.use(express.json())

app.get('/api/health', (_request, response) => {
  response.json({ status: 'ok', message: 'Task Manager API is running' })
})

app.use('/api/auth/register', registrationLimiter)
app.use('/api/auth', authRouter)
app.use('/api/items', taskRouter)
app.use('/api/categories', categoryRouter)

app.use('/api', (_request, response) => {
  response.status(404).json({ error: 'API route not found' })
})

if (process.env.NODE_ENV === 'production') {
  app.use(express.static(clientDistPath))
  app.get('*', (_request, response) => {
    response.sendFile(join(clientDistPath, 'index.html'))
  })
}

app.use(errorHandler)
