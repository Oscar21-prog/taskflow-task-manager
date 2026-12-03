import 'dotenv/config'
import { PrismaClient, TaskStatus } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  const email = process.env.TASKFLOW_SEED_EMAIL?.trim().toLowerCase()
  const password = process.env.TASKFLOW_SEED_PASSWORD

  if (!email || !password) {
    throw new Error(
      'Set TASKFLOW_SEED_EMAIL and TASKFLOW_SEED_PASSWORD in the root .env file before running the seed.',
    )
  }

  if (password.length < 8 || password.length > 72) {
    throw new Error('TASKFLOW_SEED_PASSWORD must contain 8–72 characters.')
  }

  const passwordHash = await bcrypt.hash(password, 12)

  const user = await prisma.user.upsert({
    where: { email },
    update: {},
    create: {
      name: 'Taskflow Demo',
      email,
      passwordHash,
    },
  })

  const tasks = [
    {
      id: 'taskflow-demo-pending',
      title: 'Prepare the project presentation',
      description: 'Review the slides and practice the presentation.',
      category: 'Studies',
      status: TaskStatus.PENDING,
      dueDate: null,
    },
    {
      id: 'taskflow-demo-completed',
      title: 'Review the database schema',
      description: 'Check the task and user relationships.',
      category: 'Project',
      status: TaskStatus.COMPLETED,
      dueDate: null,
    },
  ]

  for (const task of tasks) {
    const category = await prisma.category.upsert({
      where: {
        userId_name: {
          userId: user.id,
          name: task.category,
        },
      },
      update: {},
      create: {
        name: task.category,
        userId: user.id,
      },
    })

    const taskFields = {
      id: task.id,
      title: task.title,
      description: task.description,
      status: task.status,
      dueDate: task.dueDate,
    }

    await prisma.task.upsert({
      where: { id: task.id },
      update: {
        ...taskFields,
        userId: user.id,
        categoryId: category.id,
      },
      create: {
        ...taskFields,
        userId: user.id,
        categoryId: category.id,
      },
    })
  }

  console.log('Demo seed completed.')
}

main()
  .catch((error) => {
    console.error('Seed failed:', error)
    process.exitCode = 1
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
