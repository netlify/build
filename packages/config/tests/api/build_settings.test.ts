import { join } from 'path'
import { fileURLToPath } from 'url'

import { Fixture } from '@netlify/testing'
import { expect, test } from 'vitest'

type Result = { config: { build: { command?: string; publish: string } } }

const FIXTURES_DIR = fileURLToPath(new URL('fixtures', import.meta.url))

const resolveWithSite = async (fixtureName: string, site: object, flags: Record<string, unknown> = {}) =>
  (await new Fixture(import.meta.url, `./fixtures/${fixtureName}`)
    .withFlags({ token: 'test', siteId: 'test', ...flags })
    .runConfigServerAsObject([
      { path: '/api/v1/sites/test', response: site },
      { path: '/api/v1/accounts', response: [] },
      { path: '/site/test/integrations/safe', response: [] },
    ])) as Result

test('Build settings without base_rel_dir resolve paths from the repository root, unlike no build settings', async () => {
  // The fixture's `netlify.toml` sets `base = "other_base"` and `publish = "fixturePublish"`.
  const withSettings = await resolveWithSite('build_settings', { build_settings: { cmd: 'from UI' } })
  const withoutSettings = await resolveWithSite('build_settings', {})

  expect(withSettings.config.build.publish).toBe(join(FIXTURES_DIR, 'build_settings/fixturePublish'))
  expect(withoutSettings.config.build.publish).toBe(join(FIXTURES_DIR, 'build_settings/other_base/fixturePublish'))
})

test('defaultConfig.build wins over the build settings key by key', async () => {
  const { config } = await resolveWithSite(
    'empty',
    { build_settings: { cmd: 'from UI', dir: 'ui-publish' } },
    { defaultConfig: { build: { command: 'from defaultConfig' } } },
  )

  expect(config.build.command).toBe('from defaultConfig')
  expect(config.build.publish).toBe(join(FIXTURES_DIR, 'empty/ui-publish'))
})
