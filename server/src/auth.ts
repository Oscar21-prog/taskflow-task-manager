import 'dotenv/config'
import { PrismaClient } from '@prisma/client'
import Credentials from '@auth/express/providers/credentials'
import bcrypt from 'bcryptjs'
import { z } from 'zod'
export const prisma = new PrismaClient()

const credentialsSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(8),
})

if (!process.env.AUTH_SECRET) {
  throw new Error('AUTH_SECRET is required in the root .env file')
}

export const authConfig = {
  secret: process.env.AUTH_SECRET,
  trustHost: true,
  session: { strategy: 'jwt' as const },
  providers: [
    Credentials({
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        const parsed = credentialsSchema.safeParse(credentials)
        if (!parsed.success) return null

        const email = parsed.data.email.toLowerCase()
        const user = await prisma.user.findUnique({ where: { email } })

        if (!user) return null

        const passwordIsValid = await bcrypt.compare(
          parsed.data.password,
          user.passwordHash,
        )

        if (!passwordIsValid) return null

        return {
          id: user.id,
          name: user.name,
          email: user.email,
        }
      },
    }),
  ],
  callbacks: {
    async redirect({ url, baseUrl }: { url: string; baseUrl: string }) {
      const clientUrl = process.env.CLIENT_URL ?? 'http://localhost:5173'

      if (url.startsWith('/')) return `${baseUrl}${url}`

      try {
        const origin = new URL(url).origin
        if (origin === baseUrl || origin === new URL(clientUrl).origin) {
          return url
        }
      } catch {
        // Use the default URL if the callback URL is invalid.
      }

      return baseUrl
    },
  },
}
