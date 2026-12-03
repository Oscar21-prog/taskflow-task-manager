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

function withCategoryName<T extends { category: { name: string } }>(task: T) {
  return { ...task, category: task.category.name }
}

function categoryForUser(userId: string, name: string) {
  return {
    connectOrCreate: {
      where: {
        userId_name: { userId, name },
      },
      create: {
        name,
        user: { connect: { id: userId } },
      },
    },
  }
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

  const [tasks, total] = await Promise.all([
    prisma.task.findMany({
      where,
      orderBy,
      skip: (options.page - 1) * options.limit,
      take: options.limit,
      include: { category: true },
    }),
    prisma.task.count({ where }),
  ])

  return {
    items: tasks.map(withCategoryName),
    total,
    page: options.page,
    limit: options.limit,
  }
}

export async function getTask(userId: string, id: string) {
  const task = await prisma.task.findFirst({
    where: { id, userId },
    include: { category: true },
  })

  return task ? withCategoryName(task) : null
}

export async function createTask(userId: string, fields: TaskFields) {
  const task = await prisma.task.create({
    data: {
      title: fields.title,
      description: fields.description ?? null,
      category: categoryForUser(userId, fields.category ?? 'Personal'),
      status: fields.status ?? 'PENDING',
      dueDate: fields.dueDate ? new Date(fields.dueDate) : null,
      user: { connect: { id: userId } },
    },
    include: { category: true },
  })

  return withCategoryName(task)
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
  if (fields.category !== undefined) {
    data.category = categoryForUser(userId, fields.category)
  }
  if (fields.status !== undefined) data.status = fields.status
  if (fields.dueDate !== undefined) {
    data.dueDate = fields.dueDate ? new Date(fields.dueDate) : null
  }

  const task = await prisma.task.update({
    where: { id: existing.id },
    data,
    include: { category: true },
  })

  return withCategoryName(task)
}

export async function deleteTask(userId: string, id: string) {
  const existing = await prisma.task.findFirst({ where: { id, userId } })

  if (!existing) return false

  await prisma.task.delete({ where: { id: existing.id } })
  return true
}
