import { Fixture } from '@netlify/testing'
import { expect, test } from 'vitest'

import { asConfig } from '../helpers/result.js'

const CACHED_ENV = {
  INTERNAL_VAR: { sources: ['internal'], value: 'internal value' },
  LANG: { sources: ['internal'], value: 'internal value' },
  TEST: { sources: ['internal'], value: 'internal value' },
  UI_VAR: { sources: ['ui'], value: 'ui value' },
}

// A cached config is returned as-is unless a `defaultConfig` is also given, as netlify-cli does.
const resolveWithCachedEnv = async (fixtureName: string) => {
  const cachedConfig = await new Fixture(import.meta.url, `./fixtures/${fixtureName}`).runWithConfigAsObject()
  return asConfig(
    await new Fixture(import.meta.url, `./fixtures/${fixtureName}`)
      .withFlags({ cachedConfig: { ...cachedConfig, env: CACHED_ENV }, defaultConfig: {} })
      .runWithConfigAsObject(),
  )
}

test('Keeps the variables a cached config marks as internal', async () => {
  const { env } = await resolveWithCachedEnv('empty')

  expect(env['INTERNAL_VAR']).toEqual({ sources: ['internal'], value: 'internal value' })
  expect(env['UI_VAR']).toBeUndefined()
})

test('Internal variables have the lowest precedence', async () => {
  const { env } = await resolveWithCachedEnv('file_env')

  expect(env['TEST']).toEqual({ sources: ['configFile', 'internal'], value: 'testFile' })
  expect(env['LANG']).toEqual({ sources: ['general', 'internal'], value: 'en_US.UTF-8' })
})

const SITE_INFO_WITH_ENVELOPE = {
  path: '/api/v1/sites/test',
  response: {
    account_id: 'team',
    account_slug: 'team',
    build_settings: { env: { UI_ENV_VAR: 'from build settings' } },
    id: 'test',
    ssl_url: 'test',
    use_envelope: true,
  },
}

test('Ignores a failure to fetch environment variables from the API', async () => {
  const { env } = asConfig(
    await new Fixture(import.meta.url, './fixtures/empty')
      .withFlags({ token: 'test', siteId: 'test' })
      .runConfigServerAsObject([
        SITE_INFO_WITH_ENVELOPE,
        { path: '/api/v1/accounts/team/env?context_name=production&site_id=test', status: 500, response: {} },
        { path: '/api/v1/accounts/team/env?context_name=production', status: 500, response: {} },
        { path: '/site/test/integrations/safe', response: [] },
      ]),
  )

  expect(env['URL']).toEqual({ sources: ['general'], value: 'test' })
  expect(env['UI_ENV_VAR']).toBeUndefined()
})

test('Account variables cannot override read-only variables', async () => {
  const { env } = asConfig(
    await new Fixture(import.meta.url, './fixtures/empty')
      .withFlags({ token: 'test', siteId: 'test', branch: 'main' })
      .runConfigServerAsObject([
        { path: '/api/v1/sites/test', response: { account_slug: 'team' } },
        {
          path: '/api/v1/accounts',
          response: [{ slug: 'team', site_env: { BRANCH: 'from account', ACCOUNT_VAR: 'from account' } }],
        },
        { path: '/site/test/integrations/safe', response: [] },
      ]),
  )

  expect(env['ACCOUNT_VAR']).toEqual({ sources: ['account'], value: 'from account' })
  expect(env['BRANCH']).toEqual({ sources: ['general'], value: 'main' })
})

test('Uses the environment variables API for a site without build settings', async () => {
  const { env } = asConfig(
    await new Fixture(import.meta.url, './fixtures/empty')
      .withFlags({ token: 'test', siteId: 'test' })
      .runConfigServerAsObject([
        {
          path: '/api/v1/sites/test',
          response: { account_id: 'team', account_slug: 'team', id: 'test', use_envelope: true },
        },
        {
          path: '/api/v1/accounts/team/env?context_name=production&site_id=test',
          response: [
            { key: 'ENVELOPE_VAR', scopes: ['builds'], values: [{ context: 'all', value: 'envelope value' }] },
          ],
        },
        { path: '/api/v1/accounts/team/env?context_name=production', response: [] },
        { path: '/site/test/integrations/safe', response: [] },
      ]),
  )

  expect(env['ENVELOPE_VAR']).toEqual({ sources: ['ui'], value: 'envelope value' })
})
