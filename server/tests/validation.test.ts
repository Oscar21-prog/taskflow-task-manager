import assert from 'node:assert/strict'
import test from 'node:test'
import { registerSchema } from '../src/controllers/auth.controller.js'
import {
  taskInputSchema,
  taskUpdateSchema,
} from '../src/controllers/task.controller.js'

test('task input trims title and category', () => {
  const result = taskInputSchema.safeParse({
    title: '  Prepare report  ',
    category: '  Studies  ',
  })

  assert.equal(result.success, true)

  if (result.success) {
    assert.equal(result.data.title, 'Prepare report')
    assert.equal(result.data.category, 'Studies')
  }
})

test('task input rejects blank titles and unknown fields', () => {
  assert.equal(taskInputSchema.safeParse({ title: '   ' }).success, false)
  assert.equal(
    taskInputSchema.safeParse({ title: 'Valid task', userId: 'other-user' })
      .success,
    false,
  )
})

test('task update rejects an empty body and accepts a status change', () => {
  assert.equal(taskUpdateSchema.safeParse({}).success, false)
  assert.equal(
    taskUpdateSchema.safeParse({ status: 'COMPLETED' }).success,
    true,
  )
})

test('registration trims name and email', () => {
  const result = registerSchema.safeParse({
    name: '  Alex Example  ',
    email: '  alex@example.com  ',
    password: 'a-secure-password',
  })

  assert.equal(result.success, true)

  if (result.success) {
    assert.equal(result.data.name, 'Alex Example')
    assert.equal(result.data.email, 'alex@example.com')
  }
})

test('registration rejects invalid email and short password', () => {
  assert.equal(
    registerSchema.safeParse({
      name: 'Alex',
      email: 'not-an-email',
      password: 'short',
    }).success,
    false,
  )
})
