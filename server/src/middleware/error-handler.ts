import type { ErrorRequestHandler } from 'express'
import { Prisma } from '@prisma/client'

export const errorHandler: ErrorRequestHandler = (
  error,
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
