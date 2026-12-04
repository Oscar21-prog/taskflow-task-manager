import assert from 'node:assert/strict'
import { once } from 'node:events'
import type { AddressInfo } from 'node:net'
import test from 'node:test'
import { app } from '../src/app.js'

test('health is public and task routes require a session', async () => {
  const server = app.listen(0)
  await once(server, 'listening')

  try {
    const address = server.address() as AddressInfo
    const baseUrl = `http://127.0.0.1:${address.port}`

    const healthResponse = await fetch(`${baseUrl}/api/health`)
    assert.equal(healthResponse.status, 200)

    assert.equal(
      healthResponse.headers.get('x-content-type-options'),
      'nosniff',
    )

    const health = (await healthResponse.json()) as { status: string }
    assert.equal(health.status, 'ok')

    const tasksResponse = await fetch(`${baseUrl}/api/items`)
    assert.equal(tasksResponse.status, 401)
    const categoriesResponse = await fetch(`${baseUrl}/api/categories`)
    assert.equal(categoriesResponse.status, 401)
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const response = await fetch(`${baseUrl}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      })
      assert.equal(response.status, 400)
    }

    const limitedRegistration = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    })
    assert.equal(limitedRegistration.status, 429)
  } finally {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => {
        if (error) reject(error)
        else resolve()
      })
    })
  }
})
