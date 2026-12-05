import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import type { AddressInfo } from 'node:net'
import test from 'node:test'
import { app } from '../src/app.js'
import { prisma } from '../src/auth.js'

type CookieJar = Map<string, string>

function saveCookies(response: Response, jar: CookieJar) {
  for (const cookie of response.headers.getSetCookie()) {
    const [pair, ...attributes] = cookie.split(';')
    const separator = pair.indexOf('=')

    if (separator < 1) continue

    const name = pair.slice(0, separator)
    const value = pair.slice(separator + 1)
    const expired = attributes.some(
      (attribute) => attribute.trim().toLowerCase() === 'max-age=0',
    )

    if (expired) jar.delete(name)
    else jar.set(name, value)
  }
}

function cookieHeader(jar: CookieJar) {
  return [...jar.entries()]
    .map(([name, value]) => `${name}=${value}`)
    .join('; ')
}

async function register(
  baseUrl: string,
  name: string,
  email: string,
  password: string,
) {
  return fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, email, password }),
  })
}

async function signIn(baseUrl: string, email: string, password: string) {
  const jar: CookieJar = new Map()
  const csrfResponse = await fetch(`${baseUrl}/auth/csrf`)
  saveCookies(csrfResponse, jar)
  assert.equal(csrfResponse.status, 200)

  const { csrfToken } = (await csrfResponse.json()) as { csrfToken: string }

  const callbackResponse = await fetch(`${baseUrl}/auth/callback/credentials`, {
    method: 'POST',
    headers: {
      Cookie: cookieHeader(jar),
      'Content-Type': 'application/x-www-form-urlencoded',
      'X-Auth-Return-Redirect': '1',
    },
    body: new URLSearchParams({
      email,
      password,
      csrfToken,
      callbackUrl: baseUrl,
    }),
  })

  saveCookies(callbackResponse, jar)
  assert.equal(callbackResponse.ok, true)

  const callback = (await callbackResponse.json()) as { url?: string }
  assert.ok(callback.url)
  assert.equal(new URL(callback.url).searchParams.has('error'), false)

  const sessionResponse = await fetch(`${baseUrl}/auth/session`, {
    headers: { Cookie: cookieHeader(jar) },
  })
  const session = (await sessionResponse.json()) as {
    user?: { email?: string }
  }

  assert.equal(session.user?.email, email)

  return cookieHeader(jar)
}

test('users cannot read, edit, or delete another user’s task', async () => {
  const suffix = randomUUID()
  const ownerEmail = `taskflow-owner-${suffix}@example.com`
  const otherEmail = `taskflow-other-${suffix}@example.com`
  const password = 'Temporary-test-password-2026'
  const server = app.listen(0)

  await once(server, 'listening')

  try {
    const address = server.address() as AddressInfo
    const baseUrl = `http://127.0.0.1:${address.port}`

    assert.equal(
      (await register(baseUrl, 'Test Owner', ownerEmail, password)).status,
      201,
    )
    assert.equal(
      (await register(baseUrl, 'Test Other', otherEmail, password)).status,
      201,
    )

    const ownerCookie = await signIn(baseUrl, ownerEmail, password)
    const otherCookie = await signIn(baseUrl, otherEmail, password)

    const categoryName = `Test ${suffix.slice(0, 20)}`
    const categoryResponse = await fetch(`${baseUrl}/api/categories`, {
      method: 'POST',
      headers: {
        Cookie: ownerCookie,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ name: categoryName }),
    })

    assert.equal(categoryResponse.status, 201)
    const { category } = (await categoryResponse.json()) as {
      category: { id: string; name: string }
    }
    assert.equal(category.name, categoryName)

    const duplicateResponse = await fetch(`${baseUrl}/api/categories`, {
      method: 'POST',
      headers: {
        Cookie: ownerCookie,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ name: categoryName }),
    })
    assert.equal(duplicateResponse.status, 409)

    const ownerCategoriesResponse = await fetch(`${baseUrl}/api/categories`, {
      headers: { Cookie: ownerCookie },
    })
    const ownerCategories = (await ownerCategoriesResponse.json()) as {
      categories: { id: string; name: string }[]
    }
    assert.ok(
      ownerCategories.categories.some((item) => item.id === category.id),
    )

    const otherCategoriesResponse = await fetch(`${baseUrl}/api/categories`, {
      headers: { Cookie: otherCookie },
    })
    const otherCategories = (await otherCategoriesResponse.json()) as {
      categories: { id: string; name: string }[]
    }
    assert.ok(
      !otherCategories.categories.some((item) => item.id === category.id),
    )

    const createResponse = await fetch(`${baseUrl}/api/items`, {
      method: 'POST',
      headers: {
        Cookie: ownerCookie,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        title: 'Temporary ownership test',
        category: categoryName,
      }),
    })

    assert.equal(createResponse.status, 201)
    const task = (await createResponse.json()) as { id: string }
    async function createOwnerTask(title: string) {
      const response = await fetch(`${baseUrl}/api/items`, {
        method: 'POST',
        headers: {
          Cookie: ownerCookie,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ title, category: 'Personal' }),
      })

      assert.equal(response.status, 201)
      return (await response.json()) as { id: string }
    }

    await createOwnerTask(`Alpha ${suffix.slice(0, 8)}`)
    const taskToSearch = await createOwnerTask(
      `UniqueNeedle-${suffix.slice(0, 8)}`,
    )
    const searchResponse = await fetch(
      `${baseUrl}/api/items?search=UniqueNeedle`,
      { headers: { Cookie: ownerCookie } },
    )
    const searchResult = (await searchResponse.json()) as {
      items: { id: string }[]
      total: number
    }
    assert.equal(searchResponse.status, 200)
    assert.equal(searchResult.total, 1)
    assert.equal(searchResult.items[0]?.id, taskToSearch.id)
    const paginationQuery = 'limit=2&sort=title&order=asc'
    const pageOneResponse = await fetch(
      `${baseUrl}/api/items?page=1&${paginationQuery}`,
      { headers: { Cookie: ownerCookie } },
    )
    const pageTwoResponse = await fetch(
      `${baseUrl}/api/items?page=2&${paginationQuery}`,
      { headers: { Cookie: ownerCookie } },
    )
    const pageOne = (await pageOneResponse.json()) as {
      items: { id: string }[]
      total: number
      page: number
    }
    const pageTwo = (await pageTwoResponse.json()) as {
      items: { id: string }[]
      total: number
      page: number
    }

    assert.equal(pageOneResponse.status, 200)
    assert.equal(pageTwoResponse.status, 200)
    assert.equal(pageOne.total, 3)
    assert.equal(pageTwo.total, 3)
    assert.equal(pageOne.page, 1)
    assert.equal(pageTwo.page, 2)
    assert.equal(pageOne.items.length, 2)
    assert.equal(pageTwo.items.length, 1)

    const paginatedIds = [...pageOne.items, ...pageTwo.items].map(
      (item) => item.id,
    )
    assert.equal(new Set(paginatedIds).size, 3)
    const ownerFilteredResponse = await fetch(
      `${baseUrl}/api/items?category=${encodeURIComponent(categoryName)}`,
      { headers: { Cookie: ownerCookie } },
    )
    const ownerFilteredTasks = (await ownerFilteredResponse.json()) as {
      items: { id: string }[]
      total: number
    }
    assert.equal(ownerFilteredResponse.status, 200)
    assert.equal(ownerFilteredTasks.total, 1)
    assert.equal(ownerFilteredTasks.items[0]?.id, task.id)

    const otherFilteredResponse = await fetch(
      `${baseUrl}/api/items?category=${encodeURIComponent(categoryName)}`,
      { headers: { Cookie: otherCookie } },
    )
    const otherFilteredTasks = (await otherFilteredResponse.json()) as {
      total: number
    }
    assert.equal(otherFilteredResponse.status, 200)
    assert.equal(otherFilteredTasks.total, 0)

    const otherHeaders = {
      Cookie: otherCookie,
      'Content-Type': 'application/json',
    }

    assert.equal(
      (
        await fetch(`${baseUrl}/api/items/${task.id}`, {
          headers: otherHeaders,
        })
      ).status,
      404,
    )

    assert.equal(
      (
        await fetch(`${baseUrl}/api/items/${task.id}`, {
          method: 'PATCH',
          headers: otherHeaders,
          body: JSON.stringify({ title: 'Unauthorized edit' }),
        })
      ).status,
      404,
    )

    assert.equal(
      (
        await fetch(`${baseUrl}/api/items/${task.id}`, {
          method: 'DELETE',
          headers: otherHeaders,
        })
      ).status,
      404,
    )

    assert.equal(
      (
        await fetch(`${baseUrl}/api/items/${task.id}`, {
          headers: { Cookie: ownerCookie },
        })
      ).status,
      200,
    )

    assert.equal(
      (
        await fetch(`${baseUrl}/api/categories/${category.id}`, {
          method: 'PATCH',
          headers: otherHeaders,
          body: JSON.stringify({ name: 'Unauthorized category edit' }),
        })
      ).status,
      404,
    )

    assert.equal(
      (
        await fetch(`${baseUrl}/api/categories/${category.id}`, {
          method: 'DELETE',
          headers: otherHeaders,
        })
      ).status,
      404,
    )

    assert.equal(
      (
        await fetch(`${baseUrl}/api/categories/${category.id}`, {
          method: 'DELETE',
          headers: { Cookie: ownerCookie },
        })
      ).status,
      409,
    )

    const renamedCategoryName = `${categoryName} renamed`
    const renameResponse = await fetch(
      `${baseUrl}/api/categories/${category.id}`,
      {
        method: 'PATCH',
        headers: {
          Cookie: ownerCookie,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ name: renamedCategoryName }),
      },
    )
    assert.equal(renameResponse.status, 200)

    const disposableName = `Delete ${suffix.slice(0, 20)}`
    const disposableResponse = await fetch(`${baseUrl}/api/categories`, {
      method: 'POST',
      headers: {
        Cookie: ownerCookie,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ name: disposableName }),
    })
    assert.equal(disposableResponse.status, 201)

    const { category: disposableCategory } =
      (await disposableResponse.json()) as {
        category: { id: string }
      }

    const deleteResponse = await fetch(
      `${baseUrl}/api/categories/${disposableCategory.id}`,
      {
        method: 'DELETE',
        headers: { Cookie: ownerCookie },
      },
    )
    assert.equal(deleteResponse.status, 204)
  } finally {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => {
        if (error) reject(error)
        else resolve()
      })
    })

    try {
      await prisma.user.deleteMany({
        where: { email: { in: [ownerEmail, otherEmail] } },
      })
    } finally {
      await prisma.$disconnect()
    }
  }
})
