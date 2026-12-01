import { Fixture } from '@netlify/testing'
import { expect, test } from 'vitest'

const CACHED_COMMAND = 'echo cached command'

type Result = Record<string, unknown> & { config: Record<string, unknown> & { build: Record<string, unknown> } }

const resolveWithModifiedCachedConfig = async (defaultConfig: unknown) => {
  const cachedConfig = (await new Fixture(
    import.meta.url,
    './fixtures/cached_config',
  ).runWithConfigAsObject()) as Result
  const modifiedCachedConfig = {
    ...cachedConfig,
    config: { ...cachedConfig.config, build: { ...cachedConfig.config.build, command: CACHED_COMMAND } },
  }
  return await new Fixture(import.meta.url, './fixtures/cached_config')
    .withFlags({ cachedConfig: modifiedCachedConfig, defaultConfig })
    .runWithConfigAsObject()
}

test('A cached config without defaultConfig is returned as is', async () => {
  expect(await resolveWithModifiedCachedConfig(undefined)).toHaveProperty(
    ['config', 'build', 'command'],
    CACHED_COMMAND,
  )
})

test('A cached config with an empty defaultConfig is resolved again', async () => {
  expect(await resolveWithModifiedCachedConfig({})).toHaveProperty(['config', 'build', 'command'], 'echo command')
})

test('A cached config with a null defaultConfig is resolved again', async () => {
  // Current behaviour: only an undefined defaultConfig returns the cached config, so null counts as given.
  expect(await resolveWithModifiedCachedConfig(null)).toHaveProperty(['config', 'build', 'command'], 'echo command')
})

test("A cached config's token is used instead of the token option", async () => {
  const cachedConfig = (await new Fixture(
    import.meta.url,
    './fixtures/cached_config',
  ).runWithConfigAsObject()) as Result
  const resolveWithCachedToken = async (token?: string) =>
    (await new Fixture(import.meta.url, './fixtures/cached_config')
      .withFlags({ cachedConfig: { ...cachedConfig, ...(token !== undefined && { token }) }, token: 'from option' })
      .runWithConfigAsObject()) as Result

  expect(await resolveWithCachedToken('from cache')).toHaveProperty('token', 'from cache')
  expect(await resolveWithCachedToken(undefined)).toHaveProperty('token', 'from option')
})
