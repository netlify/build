import { randomUUID } from 'crypto'
import { writeFile } from 'fs/promises'
import { tmpdir } from 'os'
import { join } from 'path'
import { fileURLToPath } from 'url'

import { resolveConfig } from '@netlify/config'
import { type ServerHandler, startServer } from '@netlify/testing'
import { expect, test } from 'vitest'

// Inputs no rule checks are trusted and used as is.

const FIXTURE_DIR = fileURLToPath(new URL('fixtures/base', import.meta.url))

const resolveWithApi = async (handlers: ServerHandler) => {
  const { scheme, host, stopServer } = await startServer(handlers)
  try {
    return await resolveConfig({
      cwd: FIXTURE_DIR,
      repositoryRoot: FIXTURE_DIR,
      token: 'test',
      siteId: 'test',
      buffer: true,
      testOpts: { scheme, host },
    })
  } finally {
    await stopServer()
  }
}

const SITE_EXTENSIONS = { path: '/site/test/integrations/safe', response: [] }

test('Unexpected site information from the API is used as is', async () => {
  const { siteInfo } = await resolveWithApi([
    { path: '/api/v1/sites/test', response: { name: 42 } },
    { path: '/api/v1/accounts', response: [] },
    SITE_EXTENSIONS,
  ])

  expect(siteInfo.name).toBe(42)
})

test('Unexpected accounts from the API are used as is', async () => {
  const { accounts } = await resolveWithApi([
    { path: '/api/v1/sites/test', response: {} },
    { path: '/api/v1/accounts', response: [{ name: 'without a slug' }] },
    SITE_EXTENSIONS,
  ])

  expect(accounts).toEqual([{ name: 'without a slug' }])
})

test('An unexpected cached config is used as is', async () => {
  const cachedConfigPath = join(tmpdir(), randomUUID())
  await writeFile(cachedConfigPath, JSON.stringify({ env: {}, custom: 'value' }))
  const result = await resolveConfig({ cachedConfigPath })

  expect(result).toMatchObject({ env: {}, custom: 'value' })
})
