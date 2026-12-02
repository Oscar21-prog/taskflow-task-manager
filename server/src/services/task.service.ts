import { Prisma, TaskStatus } from '@prisma/client'
import { prisma } from '../auth.js'

type TaskFields = {
  title: string
  description?: string | null
  category?: string
  status?: TaskStatus
  dueDate?: string | null
}

type TaskUpdateFields = Partial<TaskFields>

type TaskSortField = 'title' | 'updatedAt' | 'dueDate' | 'createdAt'

type ListTasksOptions = {
  page: number
  limit: number
  search: string
  status?: TaskStatus
  sort: TaskSortField
  order: Prisma.SortOrder
}

export async function listTasks(userId: string, options: ListTasksOptions) {
  const where: Prisma.TaskWhereInput = { userId }

  if (options.search) {
    where.OR = [
      { title: { contains: options.search, mode: 'insensitive' } },
      { description: { contains: options.search, mode: 'insensitive' } },
    ]
  }

  if (options.status) {
    where.status = options.status
  }

  const orderBy: Prisma.TaskOrderByWithRelationInput = {
    [options.sort]: options.order,
  }

  const [items, total] = await Promise.all([
    prisma.task.findMany({
      where,
      orderBy,
      skip: (options.page - 1) * options.limit,
      take: options.limit,
    }),
    prisma.task.count({ where }),
  ])

  return { items, total, page: options.page, limit: options.limit }
}

export function getTask(userId: string, id: string) {
  return prisma.task.findFirst({ where: { id, userId } })
}

export function createTask(userId: string, fields: TaskFields) {
  return prisma.task.create({
    data: {
      title: fields.title,
      description: fields.description ?? null,
      category: fields.category ?? 'Personal',
      status: fields.status ?? 'PENDING',
      dueDate: fields.dueDate ? new Date(fields.dueDate) : null,
      userId,
    },
  })
}

export async function updateTask(
  userId: string,
  id: string,
  fields: TaskUpdateFields,
) {
  const existing = await prisma.task.findFirst({ where: { id, userId } })

  if (!existing) return null

  const data: Prisma.TaskUpdateInput = {}

  if (fields.title !== undefined) data.title = fields.title
  if (fields.description !== undefined) data.description = fields.description
  if (fields.category !== undefined) data.category = fields.category
  if (fields.status !== undefined) data.status = fields.status
  if (fields.dueDate !== undefined) {
    data.dueDate = fields.dueDate ? new Date(fields.dueDate) : null
  }

  return prisma.task.update({ where: { id: existing.id }, data })
}

export async function deleteTask(userId: string, id: string) {
  const existing = await prisma.task.findFirst({ where: { id, userId } })

  if (!existing) return false

  await prisma.task.delete({ where: { id: existing.id } })
  return true
}
