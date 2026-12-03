import cors from 'cors'
import express from 'express'
import { ExpressAuth } from '@auth/express'
import { authConfig } from './auth.js'
import { errorHandler } from './middleware/error-handler.js'
import authRouter from './routes/auth.routes.js'
import taskRouter from './routes/task.routes.js'
import categoryRouter from './routes/category.routes.js'

const clientUrl = process.env.CLIENT_URL ?? 'http://localhost:5173'

export const app = express()

app.use(cors({ origin: clientUrl, credentials: true }))
app.set('trust proxy', true)

// Mount Auth.js before the JSON body parser.
app.use('/auth/*', ExpressAuth(authConfig))
app.use(express.json())

app.get('/api/health', (_request, response) => {
  response.json({ status: 'ok', message: 'Task Manager API is running' })
})

app.use('/api/auth', authRouter)
app.use('/api/items', taskRouter)
app.use('/api/categories', categoryRouter)

app.use('/api', (_request, response) => {
  response.status(404).json({ error: 'API route not found' })
})

app.use(errorHandler)
