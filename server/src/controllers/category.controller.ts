import { Prisma } from '@prisma/client'
import type { NextFunction, Request, Response, RequestHandler } from 'express'
import { z } from 'zod'
import {
  createCategory,
  listCategories,
  updateCategory,
  deleteCategory,
} from '../services/category.service.js'

const categoryInputSchema = z
  .object({
    name: z.string().trim().min(1).max(40),
  })
  .strict()

function asyncHandler(
  handler: (request: Request, response: Response) => Promise<void>,
): RequestHandler {
  return (request, response, next: NextFunction) => {
    void handler(request, response).catch(next)
  }
}

export const listCategoriesController = asyncHandler(
  async (_request, response) => {
    const userId = response.locals.userId as string
    const categories = await listCategories(userId)
    response.json({ categories })
  },
)

export const createCategoryController = asyncHandler(
  async (request, response) => {
    const parsed = categoryInputSchema.safeParse(request.body)

    if (!parsed.success) {
      response.status(400).json({
        error: 'Invalid category data',
        details: parsed.error.flatten(),
      })
      return
    }

    const userId = response.locals.userId as string

    try {
      const category = await createCategory(userId, parsed.data.name)
      response.status(201).json({ category })
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        response.status(409).json({ error: 'Category already exists' })
        return
      }

      throw error
    }
  },
)

export const updateCategoryController = asyncHandler(
  async (request, response) => {
    const id = request.params.id

    if (typeof id !== 'string') {
      response.status(400).json({ error: 'Invalid category ID' })
      return
    }

    const parsed = categoryInputSchema.safeParse(request.body)

    if (!parsed.success) {
      response.status(400).json({
        error: 'Invalid category data',
        details: parsed.error.flatten(),
      })
      return
    }

    const userId = response.locals.userId as string

    try {
      const category = await updateCategory(userId, id, parsed.data.name)

      if (!category) {
        response.status(404).json({ error: 'Category not found' })
        return
      }

      response.json({ category })
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        response.status(409).json({ error: 'Category already exists' })
        return
      }

      throw error
    }
  },
)

export const deleteCategoryController = asyncHandler(
  async (request, response) => {
    const id = request.params.id

    if (typeof id !== 'string') {
      response.status(400).json({ error: 'Invalid category ID' })
      return
    }

    const result = await deleteCategory(response.locals.userId as string, id)

    if (result === 'not-found') {
      response.status(404).json({ error: 'Category not found' })
      return
    }

    if (result === 'has-tasks') {
      response.status(409).json({
        error: 'Cannot delete a category that still has tasks',
      })
      return
    }

    response.status(204).send()
  },
)
