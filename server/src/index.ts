import 'dotenv/config'
import cors from 'cors'
import express, {
  type ErrorRequestHandler,
  type NextFunction,
  type Request,
  type Response,
} from 'express'
import { ExpressAuth, getSession } from '@auth/express'
import { Prisma, TaskStatus } from '@prisma/client'
import bcrypt from 'bcryptjs'
import { z } from 'zod'
import { authConfig, prisma } from './auth.js'

const app = express()
const port = Number(process.env.PORT ?? 3000)
const clientUrl = process.env.CLIENT_URL ?? 'http://localhost:5173'

app.use(cors({ origin: clientUrl, credentials: true }))
app.set('trust proxy', true)

// Mount Auth.js before the JSON body parser.
app.use('/auth/*', ExpressAuth(authConfig))
app.use(express.json())

const registerSchema = z.object({
  name: z.string().trim().min(2).max(60),
  email: z.string().trim().email(),
  password: z.string().min(8).max(72),
})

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
  .refine(
    (value) => Object.keys(value).length > 0,
    'Provide at least one field',
  )

function asyncHandler(
  handler: (request: Request, response: Response) => Promise<void>,
) {
  return (request: Request, response: Response, next: NextFunction) => {
    handler(request, response).catch(next)
  }
}

function getTaskId(request: Request): string | null {
  const id = request.params.id
  return typeof id === 'string' ? id : null
}

app.get('/api/health', (_request, response) => {
  response.json({ status: 'ok', message: 'Task Manager API is running' })
})

app.post(
  '/api/auth/register',
  asyncHandler(async (request, response) => {
    const parsed = registerSchema.safeParse(request.body)

    if (!parsed.success) {
      response.status(400).json({
        error: 'Invalid registration data',
        details: parsed.error.flatten(),
      })
      return
    }

    const { name, password } = parsed.data
    const email = parsed.data.email.toLowerCase()
    const passwordHash = await bcrypt.hash(password, 12)

    const user = await prisma.user.create({
      data: { name, email, passwordHash },
      select: { id: true, name: true, email: true },
    })

    response.status(201).json({ user })
  }),
)

async function requireUser(
  request: Request,
  response: Response,
  next: NextFunction,
) {
  try {
    const session =
      response.locals.session ?? (await getSession(request, authConfig))
    const email = session?.user?.email

    if (!email) {
      response.status(401).json({ error: 'Unauthorized' })
      return
    }

    const user = await prisma.user.findUnique({ where: { email } })

    if (!user) {
      response.status(401).json({ error: 'Unauthorized' })
      return
    }

    response.locals.userId = user.id
    next()
  } catch (error) {
    next(error)
  }
}

app.use('/api/items', requireUser)

app.get(
  '/api/items',
  asyncHandler(async (request, response) => {
    const userId = response.locals.userId as string
    const page = Math.max(
      1,
      Number.parseInt(String(request.query.page ?? '1'), 10) || 1,
    )
    const limit = Math.min(
      50,
      Math.max(
        1,
        Number.parseInt(String(request.query.limit ?? '20'), 10) || 20,
      ),
    )
    const search =
      typeof request.query.search === 'string'
        ? request.query.search.trim()
        : ''

    const where: Prisma.TaskWhereInput = { userId }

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
    const direction: Prisma.SortOrder =
      request.query.order === 'asc' ? 'asc' : 'desc'

    let orderBy: Prisma.TaskOrderByWithRelationInput

    switch (sortField) {
      case 'title':
        orderBy = { title: direction }
        break
      case 'updatedAt':
        orderBy = { updatedAt: direction }
        break
      case 'dueDate':
        orderBy = { dueDate: direction }
        break
      default:
        orderBy = { createdAt: direction }
    }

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
    const taskId = getTaskId(request)

    if (!taskId) {
      response.status(400).json({ error: 'Invalid task ID' })
      return
    }

    const userId = response.locals.userId as string
    const item = await prisma.task.findFirst({
      where: { id: taskId, userId },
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
        userId: response.locals.userId as string,
      },
    })

    response.status(201).json(item)
  }),
)

app.patch(
  '/api/items/:id',
  asyncHandler(async (request, response) => {
    const taskId = getTaskId(request)

    if (!taskId) {
      response.status(400).json({ error: 'Invalid task ID' })
      return
    }

    const parsed = taskUpdateSchema.safeParse(request.body)

    if (!parsed.success) {
      response.status(400).json({
        error: 'Invalid task data',
        details: parsed.error.flatten(),
      })
      return
    }

    const userId = response.locals.userId as string
    const existing = await prisma.task.findFirst({
      where: { id: taskId, userId },
    })

    if (!existing) {
      response.status(404).json({ error: 'Task not found' })
      return
    }

    const fields = parsed.data
    const data: Prisma.TaskUpdateInput = {}

    if (fields.title !== undefined) data.title = fields.title
    if (fields.description !== undefined) data.description = fields.description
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
    const taskId = getTaskId(request)

    if (!taskId) {
      response.status(400).json({ error: 'Invalid task ID' })
      return
    }

    const userId = response.locals.userId as string
    const existing = await prisma.task.findFirst({
      where: { id: taskId, userId },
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
  next,
) => {
  if (response.headersSent) {
    next(error)
    return
  }

  if (
    error instanceof SyntaxError &&
    'status' in error &&
    error.status === 400
  ) {
    response.status(400).json({ error: 'Invalid JSON body' })
    return
  }
  if (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === 'P2002'
  ) {
    response.status(409).json({ error: 'That email is already registered' })
    return
  }

  console.error(error)
  response.status(500).json({ error: 'Internal server error' })
}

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
