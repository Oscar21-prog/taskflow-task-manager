import 'dotenv/config'
import { app } from './app.js'
import { prisma } from './auth.js'

const port = Number(process.env.PORT ?? 3000)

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
