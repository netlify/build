import { cleanupConfig } from '@netlify/config'
import * as fc from 'fast-check'
import { expect, test } from 'vitest'

// Loosely typed so the properties don't depend on types the rewrite changes.
const cleanup = cleanupConfig as unknown as (config: unknown) => {
  build?: { environment?: string[] }
  plugins?: { inputs: Record<string, unknown> }[]
  headers?: unknown[]
  redirects?: unknown[]
}

const BUILDBOT_VARIABLES = [
  'BRANCH',
  'CONTEXT',
  'DEPLOY_PRIME_URL',
  'DEPLOY_URL',
  'GO_VERSION',
  'NETLIFY_IMAGES_CDN_DOMAIN',
  'SITE_ID',
  'SITE_NAME',
  'URL',
]

// The properties `cleanupConfig()` prints. Any other one may hold a secret.
const PRINTED = [
  'baseRelDir',
  'build',
  'functions',
  'functionsDirectory',
  'headers',
  'headersOrigin',
  'plugins',
  'redirects',
  'redirectsOrigin',
]
const PRINTED_BUILD = [
  'base',
  'command',
  'commandOrigin',
  'edge_functions',
  'environment',
  'ignore',
  'processing',
  'publish',
  'publishOrigin',
]
const PRINTED_PLUGIN = ['inputs', 'origin', 'package']

// Every secret carries a marker that nothing printable can contain.
const SECRET = 'SECRET-'
const secret = fc.string().map((value) => `${SECRET}${value}`)
const secrets = fc.dictionary(fc.stringMatching(/^[a-z]{1,6}$/), secret, { maxKeys: 3 })
const secretValue = fc.oneof(secret, fc.array(secret, { minLength: 1, maxLength: 2 }), secrets)

// Properties outside the printed ones, real or not, holding secrets.
const unprinted = (printed: string[], real: string[]) =>
  fc.dictionary(
    fc
      .oneof(fc.constantFrom(...real), fc.stringMatching(/^[a-z][a-zA-Z_]{0,8}$/))
      .filter((name) => !printed.includes(name) && !(name in {})),
    secretValue,
    { maxKeys: 3 },
  )

const withUnprinted = <T extends object>(known: fc.Arbitrary<T>, printed: string[], real: string[]) =>
  fc.tuple(known, unprinted(printed, real)).map(([knownProperties, others]) => ({ ...others, ...knownProperties }))

const variableName = fc.oneof(fc.stringMatching(/^[A-Z][A-Z0-9_]{0,8}$/), fc.constantFrom(...BUILDBOT_VARIABLES))
const plugin = withUnprinted(
  fc.record({
    package: fc.stringMatching(/^[a-z-]{1,10}$/),
    origin: fc.constantFrom('ui', 'config', 'inline'),
    inputs: fc.dictionary(
      fc.stringMatching(/^[a-z]{1,6}$/),
      fc.oneof(fc.boolean(), fc.integer(), fc.constant(null), secretValue),
      { maxKeys: 4 },
    ),
  }),
  PRINTED_PLUGIN,
  ['pinned_version'],
)

const config = withUnprinted(
  fc.record({
    build: withUnprinted(
      fc.record({
        command: fc.string(),
        publish: fc.string(),
        environment: fc.dictionary(variableName, secret, { maxKeys: 5 }),
      }),
      PRINTED_BUILD,
      ['services'],
    ),
    plugins: fc.array(plugin, { maxLength: 3 }),
  }),
  PRINTED,
  ['context', 'dev', 'edge_functions', 'images', 'integrations', 'server'],
)

test('cleanupConfig() never prints environment values, non-boolean plugin inputs or unlisted properties', () => {
  fc.assert(
    fc.property(config, (netlifyConfig) => {
      expect(JSON.stringify(cleanup(netlifyConfig))).not.toContain(SECRET)
    }),
  )
})

test('cleanupConfig() prints the names of user environment variables, in order', () => {
  fc.assert(
    fc.property(config, (netlifyConfig) => {
      const names = Object.keys(netlifyConfig.build.environment).filter((name) => !BUILDBOT_VARIABLES.includes(name))
      const { build = {} } = cleanup(netlifyConfig)
      expect(build.environment ?? []).toEqual(names)
    }),
  )
})

test('cleanupConfig() prints only boolean plugin inputs', () => {
  fc.assert(
    fc.property(config, (netlifyConfig) => {
      const { plugins = [] } = cleanup(netlifyConfig)
      expect(plugins.map(({ inputs }) => inputs)).toEqual(
        netlifyConfig.plugins.map(({ inputs }) =>
          Object.fromEntries(Object.entries(inputs).filter(([, input]) => typeof input === 'boolean')),
        ),
      )
    }),
  )
})

test('cleanupConfig() prints at most 100 headers and redirects, the first ones', () => {
  // `size: 'max'` so that lists longer than 100 are common.
  const rules = fc.array(fc.record({ for: fc.string(), from: fc.string() }), { maxLength: 150, size: 'max' })
  fc.assert(
    fc.property(rules, rules, (headers, redirects) => {
      const cleaned = cleanup({ headers, redirects })
      expect(cleaned.headers ?? []).toEqual(headers.slice(0, 100))
      expect(cleaned.redirects ?? []).toEqual(redirects.slice(0, 100))
    }),
  )
})
