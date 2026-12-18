import { randomUUID } from 'crypto'
import { writeFile } from 'fs/promises'
import { tmpdir } from 'os'
import { join } from 'path'
import { fileURLToPath } from 'url'

import { resolveConfig } from '@netlify/config'
import { Fixture, type ServerHandler, startServer } from '@netlify/testing'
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

test('A cached config with environment variable sources added by netlify-cli is used as is', async () => {
  const result = await resolveConfig({ cwd: FIXTURE_DIR, repositoryRoot: FIXTURE_DIR })
  // netlify-cli adds `.env` file variables to its cached config before passing it to `@netlify/build`.
  const env = { ...result.env, FROM_DOTENV: { sources: ['.env file', 'general'], value: 'value' } }
  const cachedConfig: unknown = JSON.parse(JSON.stringify({ ...result, env }))
  const cached = await resolveConfig({ cachedConfig } as Parameters<typeof resolveConfig>[0])

  expect(cached.env['FROM_DOTENV']).toEqual({ sources: ['.env file', 'general'], value: 'value' })
})

test('An inlineConfig that is not an object is spread, as it always has been, with a warning', async () => {
  const { output } = await new Fixture(import.meta.url, './fixtures/base')
    // Not a string, since yargs strips the quotes around a flag's value.
    .withFlags({ inlineConfig: JSON.stringify(['a']) })
    .runConfigBinary()

  expect(output).toContain('Unexpected inlineConfig option, which should be an object, spread into one')
  expect(output).toContain('"0": "a"')
})

test('Unexpected configMutations are used as is', async () => {
  const output = await new Fixture(import.meta.url, './fixtures/base')
    .withFlags({ configMutations: [{ keys: ['build', 'command'], value: 'test' }] })
    .runWithConfig()

  expect(output).not.toContain('Unexpected configMutations')
  expect(output).toContain('"command": "test"')
})
