import { prisma } from '../auth.js'

export function listCategories(userId: string) {
  return prisma.category.findMany({
    where: { userId },
    orderBy: { name: 'asc' },
    select: {
      id: true,
      name: true,
      createdAt: true,
      updatedAt: true,
    },
  })
}

export function createCategory(userId: string, name: string) {
  return prisma.category.create({
    data: { userId, name },
    select: {
      id: true,
      name: true,
      createdAt: true,
      updatedAt: true,
    },
  })
}

export async function updateCategory(userId: string, id: string, name: string) {
  const existing = await prisma.category.findFirst({
    where: { id, userId },
  })

  if (!existing) return null

  return prisma.category.update({
    where: { id: existing.id },
    data: { name },
    select: {
      id: true,
      name: true,
      createdAt: true,
      updatedAt: true,
    },
  })
}

export async function deleteCategory(userId: string, id: string) {
  const result = await prisma.category.deleteMany({
    where: {
      id,
      userId,
      tasks: { none: {} },
    },
  })

  if (result.count > 0) return 'deleted' as const

  const existing = await prisma.category.findFirst({
    where: { id, userId },
    select: {
      _count: { select: { tasks: true } },
    },
  })

  if (!existing) return 'not-found' as const
  return 'has-tasks' as const
}
