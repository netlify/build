import { mkdir, readFile } from 'fs/promises'
import { join } from 'path'
import { fileURLToPath } from 'url'

import { resolveConfig } from '@netlify/config'
import { Ajv, type SchemaObject } from 'ajv'
import * as fc from 'fast-check'
import { parse, stringify } from 'smol-toml'
import { expect, test } from 'vitest'

import { withTempDir } from './helpers.js'

// The published JSON schema and the validation must agree on every generated `netlify.toml`, as they must on every
// fixture (`tests/schema`). The generators leave out the differences that test lists as deliberate: file system checks,
// values compared with each other, functions named after a functions property, invalid headers and redirects, and
// arrays as `schedule`. They also leave out what the validation doesn't check: `build.environment`, `images`, `dev`, a
// plugin's `origin`, and values that another one overrides, since only the merged config is validated.

const schema = JSON.parse(
  await readFile(fileURLToPath(new URL('../../schema.json', import.meta.url)), 'utf8'),
) as SchemaObject
const validateSchema = new Ajv({ allErrors: true, allowUnionTypes: true, strict: true, strictRequired: false }).compile(
  schema,
)

// Loosely typed so the property doesn't depend on types the rewrite changes.
const resolve = resolveConfig as unknown as (options: Record<string, unknown>) => Promise<unknown>

const isUserError = (error: unknown) =>
  error instanceof Error &&
  (error as { customErrorInfo?: { type?: unknown } }).customErrorInfo?.type === 'resolveConfig'

// The properties of a context are only checked when it applies, so every context is resolved, and so is a context that
// matches none, for the top-level properties a context could override.
const isAcceptedByNetlify = async (dir: string, contexts: string[]) => {
  for (const context of ['no-context-matches', ...contexts]) {
    try {
      await resolve({
        cwd: dir,
        repositoryRoot: dir,
        context,
        branch: 'no-branch-matches',
        offline: true,
        buffer: true,
      })
    } catch (error) {
      // A crash is a bug, not a rejection.
      if (!isUserError(error)) throw error
      return false
    }
  }
  return true
}

// Mostly valid values, so that a rejection can usually be traced to a single property.
const validOr = <T, U>(valid: fc.Arbitrary<T>, invalid: fc.Arbitrary<U>) =>
  fc.oneof({ weight: 59, arbitrary: valid }, { weight: 1, arbitrary: invalid })

type Model = Record<string, fc.Arbitrary<unknown>>

const optional = (model: Model) => fc.record(model, { requiredKeys: [] })

// Properties that are always invalid, so only added now and then.
const withInvalid = <T extends object>(valid: fc.Arbitrary<T>, invalid: Model) =>
  fc.tuple(valid, validOr(fc.constant({}), optional(invalid))).map(([value, extra]) => ({ ...value, ...extra }))

const word = fc.stringMatching(/^[a-z][a-z0-9-]{0,7}$/)
const urlPath = word.map((segment) => `/${segment}`)
const words = fc.array(word, { maxLength: 2 })
// Not plain objects: a plain object under a functions property names a function instead.
const notString = fc.oneof(fc.integer(), fc.boolean(), fc.constant([1]))
const notStrings = fc.oneof(word, fc.integer(), fc.constant(['a', 1]))
const notObject = fc.oneof(word, fc.integer(), words)

// The only existing directory, so that a base directory is never missing.
const BASE_DIR = 'site'

const FUNCTION_PROPERTIES = [
  'deno_import_map',
  'directory',
  'external_node_modules',
  'generator',
  'ignored_node_modules',
  'included_files',
  'memory',
  'node_bundler',
  'region',
  'schedule',
  'vcpu',
]
const functionName = word.filter((name) => !FUNCTION_PROPERTIES.includes(name))

const memory = validOr(
  fc.oneof(
    fc.integer({ min: 1024, max: 4096 }),
    fc
      .tuple(fc.integer({ min: 1024, max: 4096 }), fc.constantFrom('', 'mb', 'MB', ' mb'))
      .map(([amount, unit]) => `${String(amount)}${unit}`),
    // Only fractions that are a whole number of MB: the schema accepts others, such as `1.1gb`, which the validation
    // rejects.
    fc
      .tuple(fc.integer({ min: 2, max: 8 }), fc.constantFrom('gb', 'GB', ' gb'))
      .map(([halves, unit]) => `${String(halves / 2)}${unit}`),
  ),
  fc.oneof(
    fc.constantFrom(512, 1023, 4097, 1024.5),
    fc.constantFrom('512mb', '4097', '0.5gb', '4.5gb', '1024.5', 'big'),
  ),
)

const functionProperties = optional({
  deno_import_map: validOr(word, notString),
  external_node_modules: validOr(words, notStrings),
  ignored_node_modules: validOr(words, notStrings),
  included_files: validOr(words, notStrings),
  node_bundler: validOr(fc.constantFrom('esbuild', 'nft', 'zisi', 'none'), fc.constantFrom('webpack', 1)),
  region: validOr(word, notString),
  schedule: validOr(fc.constantFrom('@daily', '0 0 * * *', '*/5 * * * *'), fc.integer({ min: 1 })),
})
// Mutually exclusive, also once the contexts are merged, so only set outside them.
const functionResources = fc.oneof(
  fc.constant({}),
  fc.record({ memory }),
  fc.record({
    vcpu: validOr(
      fc.integer({ min: 5, max: 20 }).map((tenths) => tenths / 10),
      fc.oneof(fc.constant(3), word),
    ),
  }),
)

// The properties of `[functions]` or of one function.
const getFunctionConfig = (withResources: boolean) =>
  withInvalid(
    fc
      .tuple(functionProperties, withResources ? functionResources : fc.constant({}))
      .map(([properties, resources]) => ({ ...properties, ...resources })),
    {
      generator: fc.constant('framework@1.0.0'),
      ...(withResources && { memory: fc.constant(1024), vcpu: fc.constant(1) }),
    },
  )

// Where properties for all functions are set: at the top of `[functions]`, or under `*`. A file uses one or the other
// throughout, since `*` wins over the properties at the top, contexts included, which then go unchecked.
type AllFunctions = 'top' | '*'

const getFunctionsTable = (allFunctions: AllFunctions, withResources: boolean) => {
  const functionConfig = getFunctionConfig(withResources)
  return fc
    .tuple(
      allFunctions === 'top' ? functionConfig : fc.record({ '*': functionConfig }),
      optional({ directory: validOr(word, notString) }),
      fc.dictionary(
        functionName,
        validOr(functionConfig, fc.oneof(fc.integer(), fc.constant({ directory: 'functions' }))),
        { maxKeys: 2 },
      ),
    )
    .map(([all, directory, named]) => ({ ...all, ...directory, ...named }))
}

const edgeFunction = validOr(
  withInvalid(
    fc
      .tuple(
        fc.record({ function: validOr(word, fc.integer()) }),
        fc.oneof(
          fc.record({ path: validOr(urlPath, fc.oneof(word, fc.integer())) }),
          fc.record({ pattern: validOr(fc.constant('^/a/(.*)$'), fc.integer()) }),
        ),
        fc.oneof(
          fc.constant({}),
          fc.record({
            excludedPath: validOr(
              fc.oneof(urlPath, fc.array(urlPath, { maxLength: 2 })),
              fc.oneof(fc.integer(), fc.constant([1])),
            ),
          }),
          fc.record({ excludedPattern: validOr(fc.constant('^/a/b$'), fc.integer()) }),
        ),
        optional({
          name: validOr(word, fc.integer()),
          cache: validOr(fc.constantFrom('manual', 'off'), fc.constant('on')),
          method: validOr(
            fc.oneof(fc.constantFrom('GET', 'post', 'Delete'), fc.constant(['GET', 'OPTIONS'])),
            fc.oneof(fc.constant('TRACE'), fc.constant([])),
          ),
          header: validOr(fc.dictionary(word, fc.oneof(fc.boolean(), word), { maxKeys: 2 }), fc.constant({ a: 1 })),
        }),
      )
      .map((parts) => Object.assign({}, ...parts) as Record<string, unknown>),
    {
      unknown: fc.constant(true),
      generator: fc.constant('framework@1.0.0'),
      // Both with `path`, or both with `excludedPath`.
      pattern: fc.constant('^/b$'),
      excludedPattern: fc.constant('^/c$'),
    },
  ),
  fc.oneof(fc.constant({ path: '/a' }), fc.constant({ function: 'a' })),
)
const edgeFunctionList = fc.array(edgeFunction, { maxLength: 2 })
const edgeFunctions = validOr(edgeFunctionList, fc.oneof(fc.integer(), fc.constant({ a: 'b' })))

const pluginPackage = validOr(
  fc.constantFrom('netlify-plugin-a', 'netlify-plugin-b', '@scope/plugin', 'Plugin', './local-plugin', '/abs/plugin'),
  fc.oneof(
    fc.constantFrom(
      'plugin@1.0.0',
      '@scope/plugin@1',
      'git@github.com:a/b.git',
      'https://example.com/plugin.tgz',
      'C:\\plugin',
      'a b',
      'a/b',
    ),
    fc.integer(),
  ),
)
const plugins = validOr(
  fc.uniqueArray(
    validOr(
      withInvalid(
        fc
          .tuple(
            fc.record({ package: pluginPackage }),
            optional({
              pinned_version: validOr(fc.constant('1'), fc.integer()),
              inputs: validOr(fc.dictionary(word, word, { maxKeys: 2 }), fc.oneof(word, words)),
            }),
          )
          .map(([required, others]) => ({ ...required, ...others })),
        { unknown: fc.constant(true) },
      ),
      fc.record({ inputs: fc.constant({}) }),
    ),
    // Plugins listed twice are only rejected by the validation.
    { selector: (plugin) => (plugin as { package?: unknown }).package, maxLength: 2 },
  ),
  fc.oneof(fc.integer(), fc.constant({ package: 'netlify-plugin-a' })),
)

const serverPaths = validOr(fc.oneof(urlPath, fc.array(urlPath, { maxLength: 2 })), fc.oneof(word, fc.constant(['a'])))
const server = validOr(
  withInvalid(
    optional({
      path: serverPaths,
      excludedPath: serverPaths,
      includedFiles: validOr(words, notStrings),
      region: validOr(fc.constantFrom('cmh', 'FRA'), fc.oneof(fc.constant('iad'), fc.integer())),
      size: validOr(fc.constantFrom('small', 'Medium', 'LARGE'), fc.oneof(fc.constant('huge'), fc.integer())),
      // `min` is never above `max`, which only the validation checks.
      scale: validOr(
        withInvalid(
          optional({
            min: validOr(fc.integer({ min: 0, max: 3 }), fc.constantFrom(-1, 0.5, 'one')),
            max: validOr(fc.integer({ min: 3, max: 5 }), fc.constantFrom(0, 1.5, 'five')),
          }),
          { unknown: fc.constant(1) },
        ),
        fc.integer(),
      ),
    }),
    { generator: fc.constant('framework@1.0.0'), unknown: fc.constant(true) },
  ),
  fc.integer(),
)

const database = validOr(
  optional({ migrations: validOr(optional({ path: validOr(word, notString) }), fc.integer()) }),
  fc.integer(),
)

const buildProperties = {
  base: validOr(fc.constant(BASE_DIR), notString),
  command: validOr(fc.oneof(word, fc.constant('')), notString),
  edge_functions: validOr(word, notString),
  environment: fc.dictionary(fc.stringMatching(/^[A-Z][A-Z_]{0,7}$/), fc.oneof(word, fc.integer(), fc.boolean()), {
    maxKeys: 2,
  }),
  // Valid only: `functions.directory` wins over it, leaving it unchecked. So does a context's `functions` that isn't
  // a table, which is why one never is.
  functions: word,
  ignore: validOr(word, notString),
  publish: validOr(word, notString),
}
const build = validOr(optional(buildProperties), notObject)

const CONTEXT_NAMES = ['production', 'deploy-preview', 'branch-deploy', 'dev', 'staging', 'feature*']

const getContext = (allFunctions: AllFunctions) => {
  const functionsTable = getFunctionsTable(allFunctions, false)
  const contextProperties = { plugins, server, database }
  // A `build` table drops the build properties set next to it, unchecked, including a `functions` or `edge_functions`
  // that isn't a table of functions or an array of declarations.
  const contextEntry = validOr(
    fc.oneof(
      fc
        .tuple(
          optional(buildProperties),
          optional({
            ...contextProperties,
            edge_functions: edgeFunctions,
            functions: functionsTable,
          }),
        )
        .map(([buildEntry, others]) => ({ ...buildEntry, ...others })),
      optional({ ...contextProperties, build, edge_functions: edgeFunctionList, functions: functionsTable }),
    ),
    fc.integer(),
  )
  return validOr(fc.dictionary(fc.constantFrom(...CONTEXT_NAMES), contextEntry, { maxKeys: 2 }), fc.integer())
}

const getConfig = (allFunctions: AllFunctions) =>
  optional({
    build,
    context: getContext(allFunctions),
    database,
    edge_functions: edgeFunctions,
    functions: validOr(getFunctionsTable(allFunctions, true), notObject),
    plugins,
    server,
    spa_fallback: validOr(fc.boolean(), fc.oneof(fc.constant('true'), fc.integer())),
    unknown: word,
  })
const config = fc.oneof(getConfig('top'), getConfig('*'))

test('The JSON schema and the validation agree on generated configuration files', async () => {
  await fc.assert(
    fc.asyncProperty(config, async (generated) => {
      await withTempDir({ 'netlify.toml': stringify(generated) }, async (dir) => {
        await mkdir(join(dir, BASE_DIR))
        // As Netlify reads it: TOML has no `null` and only plain objects once converted to JSON.
        const fileConfig = JSON.parse(JSON.stringify(parse(await readFile(join(dir, 'netlify.toml'), 'utf8')))) as {
          context?: unknown
        }
        const contexts =
          typeof fileConfig.context === 'object' && fileConfig.context !== null ? Object.keys(fileConfig.context) : []

        const acceptedByNetlify = await isAcceptedByNetlify(dir, contexts)
        const acceptedBySchema = validateSchema(fileConfig)

        expect({ acceptedBySchema, errors: validateSchema.errors ?? [] }).toMatchObject({
          acceptedBySchema: acceptedByNetlify,
        })
      })
    }),
    // Each run resolves a site once per context.
    { numRuns: 300 },
  )
})
