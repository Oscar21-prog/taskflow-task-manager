import 'dotenv/config'
import cors from 'cors'
import express from 'express'
import { ExpressAuth } from '@auth/express'
import { authConfig, prisma } from './auth.js'
import { errorHandler } from './middleware/error-handler.js'
import authRouter from './routes/auth.routes.js'
import taskRouter from './routes/task.routes.js'

const app = express()
const port = Number(process.env.PORT ?? 3000)
const clientUrl = process.env.CLIENT_URL ?? 'http://localhost:5173'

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

app.use('/api', (_request, response) => {
  response.status(404).json({ error: 'API route not found' })
})

app.use(errorHandler)

async function startServer() {
  await prisma.$connect()

  app.listen(port, () => {
    console.log(`API listening at http://localhost:${port}`)
  })
}

startServer().catch((error) => {
  console.error('Could not start the API:', error)
  process.exit(1)
})
