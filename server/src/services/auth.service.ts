import bcrypt from 'bcryptjs'
import { prisma } from '../auth.js'

type RegistrationFields = {
  name: string
  email: string
  password: string
}

export async function registerUser(fields: RegistrationFields) {
  const passwordHash = await bcrypt.hash(fields.password, 12)

  return prisma.user.create({
    data: {
      name: fields.name,
      email: fields.email.toLowerCase(),
      passwordHash,
    },
    select: {
      id: true,
      name: true,
      email: true,
    },
  })
}
