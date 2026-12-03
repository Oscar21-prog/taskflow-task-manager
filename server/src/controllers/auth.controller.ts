import type { NextFunction, Request, Response, RequestHandler } from 'express'
import { z } from 'zod'
import { registerUser } from '../services/auth.service.js'

export const registerSchema = z.object({
  name: z.string().trim().min(2).max(60),
  email: z.string().trim().email(),
  password: z.string().min(8).max(72),
})

function asyncHandler(
  handler: (request: Request, response: Response) => Promise<void>,
): RequestHandler {
  return (request, response, next: NextFunction) => {
    void handler(request, response).catch(next)
  }
}

export const registerUserController = asyncHandler(
  async (request, response) => {
    const parsed = registerSchema.safeParse(request.body)

    if (!parsed.success) {
      response.status(400).json({
        error: 'Invalid registration data',
        details: parsed.error.flatten(),
      })
      return
    }

    const user = await registerUser(parsed.data)
    response.status(201).json({ user })
  },
)
