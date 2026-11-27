import 'dotenv/config'
import cors from 'cors'
import express, {
  type ErrorRequestHandler,
  type NextFunction,
  type Request,
  type Response,
} from 'express'
import { Prisma, PrismaClient, TaskStatus } from '@prisma/client'
import { z } from 'zod'

const prisma = new PrismaClient()
const app = express()
const port = Number(process.env.PORT ?? 3000)
const clientUrl = process.env.CLIENT_URL ?? 'http://localhost:5173'

app.use(cors({ origin: clientUrl, credentials: true }))
app.use(express.json())

let demoUserId = ''

const taskInputSchema = z
  .object({
    title: z.string().trim().min(1).max(120),
    description: z.string().trim().max(1000).nullable().optional(),
    category: z.string().trim().min(1).max(40).optional(),
    status: z.enum(['PENDING', 'COMPLETED']).optional(),
    dueDate: z
      .string()
      .nullable()
      .optional()
      .refine(
        (value) => value == null || !Number.isNaN(Date.parse(value)),
        'dueDate must be a valid date',
      ),
  })
  .strict()

const taskUpdateSchema = taskInputSchema
  .partial()
  .refine((value) => Object.keys(value).length > 0, 'Provide at least one field')

function asyncHandler(
  handler: (request: Request, response: Response) => Promise<void>,
) {
  return (request: Request, response: Response, next: NextFunction) => {
    handler(request, response).catch(next)
  }
}

app.get('/api/health', (_request, response) => {
  response.json({ status: 'ok', message: 'Task Manager API is running' })
})

app.get(
  '/api/items',
  asyncHandler(async (request, response) => {
    const page = Math.max(
      1,
      Number.parseInt(String(request.query.page ?? '1'), 10) || 1,
    )
    const limit = Math.min(
      50,
      Math.max(1, Number.parseInt(String(request.query.limit ?? '20'), 10) || 20),
    )
    const search =
      typeof request.query.search === 'string'
        ? request.query.search.trim()
        : ''

    const where: Prisma.TaskWhereInput = { userId: demoUserId }

    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ]
    }

    if (
      request.query.status === 'PENDING' ||
      request.query.status === 'COMPLETED'
    ) {
      where.status = request.query.status as TaskStatus
    }

    const sortField =
      typeof request.query.sort === 'string' ? request.query.sort : 'createdAt'
    const direction = request.query.order === 'asc' ? 'asc' : 'desc'

    const orderBy =
      sortField === 'title'
        ? { title: direction }
        : sortField === 'updatedAt'
          ? { updatedAt: direction }
          : sortField === 'dueDate'
            ? { dueDate: direction }
            : { createdAt: direction }

    const [items, total] = await Promise.all([
      prisma.task.findMany({
        where,
        orderBy,
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.task.count({ where }),
    ])

    response.json({ items, total, page, limit })
  }),
)

app.get(
  '/api/items/:id',
  asyncHandler(async (request, response) => {
    const item = await prisma.task.findFirst({
      where: { id: request.params.id, userId: demoUserId },
    })

    if (!item) {
      response.status(404).json({ error: 'Task not found' })
      return
    }

    response.json(item)
  }),
)

app.post(
  '/api/items',
  asyncHandler(async (request, response) => {
    const parsed = taskInputSchema.safeParse(request.body)

    if (!parsed.success) {
      response.status(400).json({
        error: 'Invalid task data',
        details: parsed.error.flatten(),
      })
      return
    }

    const data = parsed.data
    const item = await prisma.task.create({
      data: {
        title: data.title,
        description: data.description ?? null,
        category: data.category ?? 'Personal',
        status: data.status ?? 'PENDING',
        dueDate: data.dueDate ? new Date(data.dueDate) : null,
        userId: demoUserId,
      },
    })

    response.status(201).json(item)
  }),
)

app.patch(
  '/api/items/:id',
  asyncHandler(async (request, response) => {
    const parsed = taskUpdateSchema.safeParse(request.body)

    if (!parsed.success) {
      response.status(400).json({
        error: 'Invalid task data',
        details: parsed.error.flatten(),
      })
      return
    }

    const existing = await prisma.task.findFirst({
      where: { id: request.params.id, userId: demoUserId },
    })

    if (!existing) {
      response.status(404).json({ error: 'Task not found' })
      return
    }

    const data: Prisma.TaskUpdateInput = {}
    const fields = parsed.data

    if (fields.title !== undefined) data.title = fields.title
    if (fields.description !== undefined) {
      data.description = fields.description
    }
    if (fields.category !== undefined) data.category = fields.category
    if (fields.status !== undefined) data.status = fields.status
    if (fields.dueDate !== undefined) {
      data.dueDate = fields.dueDate ? new Date(fields.dueDate) : null
    }

    const item = await prisma.task.update({
      where: { id: existing.id },
      data,
    })

    response.json(item)
  }),
)

app.delete(
  '/api/items/:id',
  asyncHandler(async (request, response) => {
    const existing = await prisma.task.findFirst({
      where: { id: request.params.id, userId: demoUserId },
    })

    if (!existing) {
      response.status(404).json({ error: 'Task not found' })
      return
    }

    await prisma.task.delete({ where: { id: existing.id } })
    response.status(204).send()
  }),
)

app.use('/api', (_request, response) => {
  response.status(404).json({ error: 'API route not found' })
})

const errorHandler: ErrorRequestHandler = (
  error: unknown,
  _request,
  response,
  _next,
) => {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    console.error(error.message)
  } else {
    console.error(error)
  }

  response.status(500).json({ error: 'Internal server error' })
}

app.use(errorHandler)

async function startServer() {
  const demoUser = await prisma.user.upsert({
    where: { email: 'demo@taskflow.local' },
    update: {},
    create: {
      name: 'Demo User',
      email: 'demo@taskflow.local',
      passwordHash: 'development-only-placeholder',
    },
  })

  demoUserId = demoUser.id

  app.listen(port, () => {
    console.log(`API listening at http://localhost:${port}`)
  })
}

startServer().catch((error) => {
  console.error('Could not start the API:', error)
  process.exit(1)
})