import { isAbsolute } from 'path'

import * as fc from 'fast-check'
import { stringify } from 'smol-toml'
import { expect, test } from 'vitest'

import { getPath, isPlainObject, resolveSite as resolveAnySite, withTempDir } from './helpers.js'

interface ResolvedConfig {
  build: {
    command?: string
    commandOrigin?: string
    environment: unknown
    processing: Record<string, unknown>
    publish: string
    publishOrigin: string
    services: unknown
  }
  functions: Record<string, unknown>
  headers: unknown
  plugins: { package?: unknown; inputs?: unknown; origin?: unknown }[]
  redirects: unknown
}

const resolveSite = async (dir: string, options?: Record<string, unknown>) => {
  const { buildDir, config } = await resolveAnySite(dir, options)
  return { buildDir, config: config as unknown as ResolvedConfig }
}

// Each run resolves a whole site on disk.
const RUNS = { numRuns: 50 }

const LAYERS = [
  { name: 'defaultConfig', origin: 'ui' },
  { name: 'file', origin: 'config' },
  { name: 'production context', origin: 'config' },
  { name: 'branch context', origin: 'config' },
  { name: 'inlineConfig', origin: 'inline' },
] as const

// Often unset or blank, so that no layer setting it, or the highest one blanking it, both come up.
const command = fc.oneof(
  { weight: 3, arbitrary: fc.constant(undefined) },
  { weight: 1, arbitrary: fc.constantFrom('', ' ', '\t') },
  { weight: 2, arbitrary: fc.string({ minLength: 1 }) },
)

test('build.command comes from the highest layer that sets it, and a blank one erases it', async () => {
  await fc.assert(
    fc.asyncProperty(fc.tuple(command, command, command, command, command), async (commands) => {
      const [fromDefault, fromFile, fromContext, fromBranch, fromInline] = commands
      const toml = stringify({
        ...(fromFile === undefined ? {} : { build: { command: fromFile } }),
        context: {
          ...(fromContext === undefined ? {} : { production: { command: fromContext } }),
          ...(fromBranch === undefined ? {} : { main: { command: fromBranch } }),
        },
      })
      const { config } = await withTempDir({ 'netlify.toml': toml }, (dir) =>
        resolveSite(dir, {
          defaultConfig: fromDefault === undefined ? {} : { build: { command: fromDefault } },
          inlineConfig: fromInline === undefined ? {} : { build: { command: fromInline } },
        }),
      )

      const highest = commands.findLastIndex((layerCommand) => layerCommand !== undefined)
      const expected = commands[highest]
      if (expected === undefined || expected.trim() === '') {
        expect(config.build.command).toBeUndefined()
      } else {
        expect(config.build.command).toBe(expected)
        expect(config.build.commandOrigin).toBe(LAYERS[highest]?.origin)
      }
    }),
    RUNS,
  )
})

test('Context entries apply by exact name, else by wildcard in key order, the branch after the context', async () => {
  const contextName = fc.constantFrom('production', 'deploy-preview', 'branch-deploy')
  const branchName = fc.constantFrom('main', 'feat/one', 'feat/two')
  const entryKeys = fc.uniqueArray(
    fc.constantFrom<string>(
      'production',
      'deploy-preview',
      'branch-deploy',
      'main',
      'feat/one',
      'feat/two',
      '*',
      'deploy-*',
      'branch-*',
      'feat/*',
      'feat/t*',
      'other',
    ),
    { maxLength: 6 },
  )

  await fc.assert(
    fc.asyncProperty(contextName, branchName, entryKeys, async (context, branch, keys) => {
      const toml = stringify({
        build: { command: 'top level' },
        context: Object.fromEntries(keys.map((key) => [key, { command: `from ${key}` }])),
      })
      const { config } = await withTempDir({ 'netlify.toml': toml }, (dir) => resolveSite(dir, { context, branch }))

      const matching = (name: string) =>
        keys.includes(name) ? [name] : keys.filter((key) => key.endsWith('*') && name.startsWith(key.slice(0, -1)))
      const last = [...matching(context), ...matching(branch)].at(-1)
      expect(config.build.command).toBe(last === undefined ? 'top level' : `from ${last}`)
    }),
    RUNS,
  )
})

const word = fc.stringMatching(/^[a-z][a-z0-9]{0,5}$/)
const nonBlank = fc.string({ minLength: 1 }).filter((value) => value.trim() !== '')
const urlPath = word.map((segment) => `/${segment}`)

const validConfig = fc.record(
  {
    build: fc.record(
      {
        command: nonBlank,
        publish: fc.array(word, { minLength: 1, maxLength: 2 }).map((segments) => segments.join('/')),
        environment: fc.dictionary(fc.stringMatching(/^[A-Z][A-Z_]{0,7}$/), fc.string(), { maxKeys: 3 }),
        ignore: nonBlank,
        processing: fc.record({ css: fc.record({ minify: fc.boolean() }) }, { requiredKeys: [] }),
      },
      { requiredKeys: [] },
    ),
    functions: fc.dictionary(
      fc.oneof(fc.constant('*'), word),
      fc.record(
        {
          node_bundler: fc.constantFrom('esbuild', 'nft', 'zisi', 'none'),
          included_files: fc.array(word, { maxLength: 2 }),
          external_node_modules: fc.array(word, { maxLength: 2 }),
        },
        { requiredKeys: [] },
      ),
      { maxKeys: 2 },
    ),
    plugins: fc.uniqueArray(
      fc.record(
        { package: word, inputs: fc.dictionary(word, fc.oneof(fc.boolean(), fc.string()), { maxKeys: 2 }) },
        { requiredKeys: ['package'] },
      ),
      { selector: ({ package: packageName }) => packageName, maxLength: 3 },
    ),
    headers: fc.array(
      fc.record({
        for: urlPath,
        values: fc.dictionary(fc.stringMatching(/^X-[A-Za-z]{1,6}$/), word, { minKeys: 1, maxKeys: 2 }),
      }),
      { maxLength: 2 },
    ),
    redirects: fc.array(
      fc.record(
        { from: urlPath, to: urlPath, status: fc.constantFrom(200, 301, 302, 404) },
        { requiredKeys: ['from'] },
      ),
      { maxLength: 2 },
    ),
  },
  { requiredKeys: [] },
)

const ORIGINS = ['ui', 'config', 'inline']

test('Any valid configuration resolves to a complete one', async () => {
  await fc.assert(
    fc.asyncProperty(validConfig, validConfig, validConfig, async (fromDefault, fromFile, fromInline) => {
      const { config, buildDir } = await withTempDir({ 'netlify.toml': stringify(fromFile) }, (dir) =>
        resolveSite(dir, { defaultConfig: fromDefault, inlineConfig: fromInline }),
      )
      const { build } = config

      expect(isAbsolute(build.publish)).toBe(true)
      expect(build.publish.startsWith(buildDir)).toBe(true)
      const publishLayer = [fromDefault, fromFile, fromInline].findLastIndex((layer) => layer.build?.publish)
      expect(build.publishOrigin).toBe(publishLayer === -1 ? 'default' : ORIGINS[publishLayer])
      expect(build.commandOrigin === undefined).toBe(build.command === undefined)

      expect(isPlainObject(build.environment)).toBe(true)
      expect(isPlainObject(build.services)).toBe(true)
      for (const kind of ['css', 'html', 'images', 'js']) {
        expect(isPlainObject(build.processing[kind])).toBe(true)
      }
      expect(isPlainObject(config.functions['*'])).toBe(true)
      expect(Array.isArray(config.headers)).toBe(true)
      expect(Array.isArray(config.redirects)).toBe(true)
      expect(Object.keys(config).slice(-2)).toEqual(['headers', 'redirects'])

      // Merged by package, in order of first appearance, with the inputs merged and the last layer's origin.
      const sources = [fromDefault, fromFile, fromInline].flatMap((layer, index) =>
        (layer.plugins ?? []).map((plugin) => ({ ...plugin, origin: ORIGINS[index] })),
      )
      expect(config.plugins.map(({ package: packageName }) => packageName)).toEqual([
        ...new Set(sources.map(({ package: packageName }) => packageName)),
      ])
      for (const { package: packageName, inputs, origin } of config.plugins) {
        const pluginSources = sources.filter((source) => source.package === packageName)
        expect(origin).toBe(pluginSources.at(-1)?.origin)
        expect(inputs).toEqual(
          pluginSources.reduce<Record<string, unknown>>((all, source) => ({ ...all, ...source.inputs }), {}),
        )
      }
    }),
    RUNS,
  )
})

// A function's configuration, with properties that normalization and path resolution leave as they are.
const functionConfig = fc.record(
  {
    external_node_modules: fc.array(word, { maxLength: 2 }),
    node_bundler: fc.constantFrom('esbuild', 'nft', 'zisi', 'none'),
    region: word,
  },
  { requiredKeys: [] },
)

test('A top-level functions property applies to every function, unless it is an object, which names a function', async () => {
  const functions = fc.record(
    {
      '*': functionConfig,
      external_node_modules: fc.oneof(fc.array(word, { maxLength: 2 }), functionConfig),
      generator: fc.oneof(word, functionConfig),
      node_bundler: fc.oneof(fc.constantFrom('esbuild', 'nft', 'zisi', 'none'), functionConfig),
      region: fc.oneof(word, functionConfig),
    },
    { requiredKeys: [] },
  )

  await fc.assert(
    // `generator` can only be set by frameworks, so through `inlineConfig`.
    fc.asyncProperty(functions, async (inlineFunctions) => {
      const { config } = await withTempDir({}, (dir) =>
        resolveSite(dir, { inlineConfig: { functions: inlineFunctions } }),
      )

      const { '*': wildcard = {}, ...properties } = inlineFunctions
      for (const [property, value] of Object.entries(properties)) {
        if (isPlainObject(value)) {
          expect(config.functions[property]).toEqual(value)
        } else {
          // Values already in `'*'` win.
          const expected = property in wildcard ? wildcard[property as keyof typeof wildcard] : value
          expect((config.functions['*'] as Record<string, unknown>)[property]).toEqual(expected)
          expect(config.functions[property]).toBeUndefined()
        }
      }
    }),
    RUNS,
  )
})

// Each place a framework can set `generator`: the config, the error label, and where the value ends up.
const GENERATOR_PLACES = {
  server: (value: string) => ({ config: { server: { generator: value } }, label: 'server.generator' }),
  function: (value: string, name: string) => ({
    config: { functions: { [name]: { generator: value } } },
    label: `functions.${name}.generator`,
  }),
  functions: (value: string) => ({ config: { functions: { generator: value } }, label: 'functions.generator' }),
}

test('generator is rejected in netlify.toml, contexts included, and accepted from inlineConfig', async () => {
  const place = fc.constantFrom(...(Object.keys(GENERATOR_PLACES) as (keyof typeof GENERATOR_PLACES)[]))
  // Context entries are checked whether they apply or not.
  const contextName = fc.option(word, { nil: undefined })

  await fc.assert(
    fc.asyncProperty(place, word, word, contextName, async (placeName, value, functionName, inContext) => {
      const { config: placeConfig, label } = GENERATOR_PLACES[placeName](value, functionName)
      const toml = stringify(inContext === undefined ? placeConfig : { context: { [inContext]: placeConfig } })

      const error = await withTempDir({ 'netlify.toml': toml }, (dir) =>
        resolveSite(dir).then(
          () => undefined,
          (error: unknown) => error as Error & { customErrorInfo?: unknown },
        ),
      )
      expect(error?.message).toContain(`${label} can only be set by a framework, through the Frameworks API.`)
      expect(error?.customErrorInfo).toEqual({ type: 'resolveConfig' })

      const { config } = await withTempDir({}, (dir) => resolveSite(dir, { inlineConfig: placeConfig }))
      const resolved: Record<string, unknown> = { ...config }
      const path = placeName === 'functions' ? ['functions', '*', 'generator'] : label.split('.')
      expect(getPath(resolved, path)).toBe(value)
    }),
    RUNS,
  )
})
