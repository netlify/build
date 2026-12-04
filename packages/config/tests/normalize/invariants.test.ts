import { resolveConfig } from '@netlify/config'
import { Fixture } from '@netlify/testing'
import { expect, test } from 'vitest'

const resolveFixture = (fixtureName: string, flags: Record<string, unknown> = {}) =>
  resolveConfig(new Fixture(import.meta.url, `./fixtures/${fixtureName}`).withFlags(flags).getConfigFlags())

test('build.commandOrigin is set whenever build.command is', async () => {
  const origins = await Promise.all(
    [
      resolveFixture('command_origin_config'),
      resolveFixture('command_origin_context'),
      resolveFixture('empty', { defaultConfig: { build: { command: 'ui' } } }),
      resolveFixture('empty', { inlineConfig: { build: { command: 'inline' } } }),
      resolveFixture('empty', {
        configMutations: [{ keys: ['build', 'command'], value: 'mutation', event: 'onPreBuild' }],
      }),
    ].map(async (result) => {
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access -- `resolveConfig`'s result is untyped until its rewrite
      const { command, commandOrigin } = (await result).config.build
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment -- `resolveConfig`'s result is untyped until its rewrite
      return { command, commandOrigin }
    }),
  )
  expect(origins).toEqual([
    { command: 'test', commandOrigin: 'config' },
    { command: 'test', commandOrigin: 'config' },
    { command: 'ui', commandOrigin: 'ui' },
    { command: 'inline', commandOrigin: 'inline' },
    // Current behaviour: mutations are applied to the inline config, so they share its origin.
    { command: 'mutation', commandOrigin: 'inline' },
  ])
})

test('A lowercase build key wins over its capitalized twin, in either order', async () => {
  const resolveBuild = async (build: Record<string, string>) =>
    (
      (await new Fixture(import.meta.url, './fixtures/empty')
        .withFlags({ inlineConfig: { build } })
        .runWithConfigAsObject()) as { config: { build: { command: string } } }
    ).config.build.command

  expect(await resolveBuild({ Command: 'capitalized', command: 'lowercase' })).toBe('lowercase')
  expect(await resolveBuild({ command: 'lowercase', Command: 'capitalized' })).toBe('lowercase')
})
