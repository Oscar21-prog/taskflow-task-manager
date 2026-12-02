import type { NextFunction, Request, Response } from 'express'
import { getSession } from '@auth/express'
import { authConfig, prisma } from '../auth.js'

export async function requireUser(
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
