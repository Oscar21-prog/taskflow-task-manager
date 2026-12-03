import type { NextFunction, Request, Response, RequestHandler } from 'express'
import { z } from 'zod'
import {
  createTask,
  deleteTask,
  getTask,
  listTasks,
  getTaskStats,
  updateTask,
} from '../services/task.service.js'

export const taskInputSchema = z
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

export const taskUpdateSchema = taskInputSchema
  .partial()
  .refine(
    (value) => Object.keys(value).length > 0,
    'Provide at least one field',
  )

function asyncHandler(
  handler: (request: Request, response: Response) => Promise<void>,
): RequestHandler {
  return (request, response, next: NextFunction) => {
    void handler(request, response).catch(next)
  }
}

function getTaskId(request: Request): string | null {
  const id = request.params.id
  return typeof id === 'string' ? id : null
}

export const listTasksController = asyncHandler(async (request, response) => {
  const page = Math.max(
    1,
    Number.parseInt(String(request.query.page ?? '1'), 10) || 1,
  )
  const limit = Math.min(
    50,
    Math.max(1, Number.parseInt(String(request.query.limit ?? '20'), 10) || 20),
  )
  const search =
    typeof request.query.search === 'string' ? request.query.search.trim() : ''

  const status =
    request.query.status === 'PENDING' || request.query.status === 'COMPLETED'
      ? request.query.status
      : undefined

  const category =
    typeof request.query.category === 'string'
      ? request.query.category.trim()
      : undefined

  const requestedSort =
    typeof request.query.sort === 'string' ? request.query.sort : 'createdAt'

  const sort =
    requestedSort === 'title' ||
    requestedSort === 'updatedAt' ||
    requestedSort === 'dueDate'
      ? requestedSort
      : 'createdAt'

  const order = request.query.order === 'asc' ? 'asc' : 'desc'
  const userId = response.locals.userId as string

  const result = await listTasks(userId, {
    page,
    limit,
    search,
    status,
    category,
    sort,
    order,
  })

  response.json(result)
})

export const getTaskStatsController = asyncHandler(
  async (_request, response) => {
    const stats = await getTaskStats(response.locals.userId as string)
    response.json(stats)
  },
)

export const getTaskController = asyncHandler(async (request, response) => {
  const id = getTaskId(request)

  if (!id) {
    response.status(400).json({ error: 'Invalid task ID' })
    return
  }

  const userId = response.locals.userId as string
  const task = await getTask(userId, id)

  if (!task) {
    response.status(404).json({ error: 'Task not found' })
    return
  }

  response.json(task)
})

export const createTaskController = asyncHandler(async (request, response) => {
  const parsed = taskInputSchema.safeParse(request.body)

  if (!parsed.success) {
    response.status(400).json({
      error: 'Invalid task data',
      details: parsed.error.flatten(),
    })
    return
  }

  const userId = response.locals.userId as string
  const task = await createTask(userId, parsed.data)

  response.status(201).json(task)
})

export const updateTaskController = asyncHandler(async (request, response) => {
  const id = getTaskId(request)

  if (!id) {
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
  const task = await updateTask(userId, id, parsed.data)

  if (!task) {
    response.status(404).json({ error: 'Task not found' })
    return
  }

  response.json(task)
})

export const deleteTaskController = asyncHandler(async (request, response) => {
  const id = getTaskId(request)

  if (!id) {
    response.status(400).json({ error: 'Invalid task ID' })
    return
  }

  const userId = response.locals.userId as string
  const deleted = await deleteTask(userId, id)

  if (!deleted) {
    response.status(404).json({ error: 'Task not found' })
    return
  }

  response.status(204).send()
})
