import { CronExpressionParser } from 'cron-parser'
import validateNpmPackageName from 'validate-npm-package-name'
import * as z from 'zod'

import { createEdgeFunctionsSchema, EDGE_FUNCTIONS_PROPERTIES } from '../edge_functions.js'
import { bundlers, WILDCARD_ALL as FUNCTIONS_CONFIG_WILDCARD_ALL } from '../functions_config.js'
import { isPlainObj } from '../utils/is_plain_obj.js'

import {
  functionsDirectoryCheck,
  isArrayOfObjects,
  isArrayOfStrings,
  isBoolean,
  isString,
  validProperties,
} from './helpers.js'
import { checked, createRules, ruleIssue } from './rule.js'
import type { PathSegment } from './types.js'

// Hand-written checks rather than Zod's own, for clearer error messages. Each stage's rules are
// declared in priority order, and a stage relies on the earlier stages' checks having passed.

const plainObject = z.record(z.string(), z.unknown())

/** A configuration source before any check: a TOML table or a JSON object. */
export const rawConfigSchema = plainObject
export type RawConfig = z.output<typeof rawConfigSchema>
const arrayOfObjects = z.array(plainObject)

const isValidCronExpression = (cron: unknown) => {
  try {
    CronExpressionParser.parse(cron as string)
    return true
  } catch {
    return false
  }
}

const FUNCTION_MEMORY_PATTERN = /^(\d+(?:\.\d+)?)\s*(mb|gb)?$/i
const FUNCTION_MEMORY_MIN_MB = 1024
const FUNCTION_MEMORY_MAX_MB = 4096

const parseMegabytes = (value: string) => {
  const match = FUNCTION_MEMORY_PATTERN.exec(value.trim())

  if (match === null) {
    return Number.NaN
  }

  const [, amount = '', unit = ''] = match
  return Number.parseFloat(amount) * (unit.toLowerCase() === 'gb' ? 1024 : 1)
}

const isValidFunctionMemory = (value: unknown) => {
  const megabytes = isString(value) ? parseMegabytes(value) : value

  return (
    typeof megabytes === 'number' &&
    Number.isInteger(megabytes) &&
    megabytes >= FUNCTION_MEMORY_MIN_MB &&
    megabytes <= FUNCTION_MEMORY_MAX_MB
  )
}

const SERVER_PROPERTIES = ['excludedPath', 'includedFiles', 'path', 'region', 'scale', 'size', 'stickySessions']
// Set only through the Frameworks API.
const SERVER_INTERNAL_PROPERTIES = ['generator']
const SERVER_REGIONS = ['cmh', 'fra'] as const
const SERVER_SIZES = ['small', 'medium', 'large'] as const
const SERVER_SCALE_PROPERTIES = ['min', 'max']

const isIntegerFrom =
  (min: number) =>
  (value: unknown): value is number =>
    typeof value === 'number' && Number.isInteger(value) && value >= min
const isScaleMin = isIntegerFrom(0)
const isScaleMax = isIntegerFrom(1)

const isServerPath = (value: unknown) => isString(value) && value.startsWith('/')
const isServerPaths = (value: unknown) => isServerPath(value) || (Array.isArray(value) && value.every(isServerPath))

// Ranked after `min` and `max` but checked before them, so it only fails when they pass.
const isServerScaleOrdered = (value: unknown) => {
  if (!isPlainObj(value)) {
    return true
  }

  const { min, max } = value
  return !isScaleMin(min) || !isScaleMax(max) || min <= max
}

// Earlier checks ensure plugin entries are objects.
const plugin = (value: unknown): Partial<Record<'package', unknown>> => (isPlainObj(value) ? value : {})

/** The function name, in examples of `functions.<name>.*`. */
const functionName = (path: PathSegment[]) => String(path[1])

/** Before case normalization. */
const preCaseRule = createRules()
const buildObject = preCaseRule({
  message: 'must be a plain object.',
  example: () => ({ build: { command: 'npm run build' } }),
})

export const PRE_CASE_NORMALIZE_SCHEMA = z.looseObject({
  build: checked(plainObject, [buildObject, isPlainObj]).optional(),
})

/**
 * Only on the user's `netlify.toml`, not on configuration from the UI, the CLI or the Frameworks
 * API. This restricts the properties users may set, excluding those reserved for platform-generated
 * configuration such as `generator`.
 */
const configFileRule = createRules()
const edgeFunctionsUserProperties = validProperties(EDGE_FUNCTIONS_PROPERTIES, [])
const edgeFunctionUserProperties = configFileRule({
  message: edgeFunctionsUserProperties.message,
  example: () => ({ edge_functions: [{ path: '/hello', function: 'hello' }] }),
})
const FRAMEWORKS_ONLY_MESSAGE = 'can only be set by a framework, through the Frameworks API.'
const serverGeneratorReserved = configFileRule({
  message: FRAMEWORKS_ONLY_MESSAGE,
  example: () => ({ server: { path: '/api/*', size: 'small' } }),
})
const functionsGeneratorReserved = configFileRule({
  message: FRAMEWORKS_ONLY_MESSAGE,
  example: () => ({ functions: { memory: '2gb' } }),
})
const functionGeneratorReserved = configFileRule({
  message: FRAMEWORKS_ONLY_MESSAGE,
  example: (_value, _key, path) => ({ functions: { [functionName(path)]: { memory: '2gb' } } }),
})

export const CONFIG_FILE_SCHEMA = z.looseObject({}).check((ctx) => {
  const { edge_functions: edgeFunctions, server, functions } = ctx.value

  // Entries that aren't objects get a clearer error from the merged configuration's checks, later.
  if (Array.isArray(edgeFunctions) || isPlainObj(edgeFunctions)) {
    for (const [key, edgeFunction] of Object.entries(edgeFunctions)) {
      if (isPlainObj(edgeFunction) && !edgeFunctionsUserProperties.check(edgeFunction)) {
        const segment = Array.isArray(edgeFunctions) ? Number(key) : key
        ctx.issues.push(ruleIssue(edgeFunctionUserProperties, edgeFunction, ['edge_functions', segment]))
      }
    }
  }

  if (isPlainObj(server) && server['generator'] !== undefined) {
    ctx.issues.push(ruleIssue(serverGeneratorReserved, server['generator'], ['server', 'generator']))
  }

  if (!isPlainObj(functions)) {
    return
  }

  // An object means a function named `generator`.
  if (functions['generator'] !== undefined && !isPlainObj(functions['generator'])) {
    ctx.issues.push(ruleIssue(functionsGeneratorReserved, functions['generator'], ['functions', 'generator']))
  }

  for (const [name, functionConfig] of Object.entries(functions)) {
    if (isPlainObj(functionConfig) && functionConfig['generator'] !== undefined) {
      ctx.issues.push(
        ruleIssue(functionGeneratorReserved, functionConfig['generator'], ['functions', name, 'generator']),
      )
    }
  }
})

// Properties that get an `origin` are checked twice: before the origin is added, and after
// contexts are merged, since contexts can set them too.
const createOriginShape = function (rule: ReturnType<typeof createRules>) {
  const command = rule({
    message: 'must be a string',
    example: () => ({ build: { command: 'npm run build' } }),
  })
  const plugins = rule({
    message: 'must be an array of objects.',
    example: () => ({ plugins: [{ package: 'netlify-plugin-one' }, { package: 'netlify-plugin-two' }] }),
  })
  return {
    build: z.looseObject({ command: checked(z.string(), [command, isString]).optional() }).optional(),
    plugins: checked(arrayOfObjects, [plugins, isArrayOfObjects]).optional(),
  }
}

/** Before `defaultConfig` is merged. */
export const PRE_MERGE_SCHEMA = z.looseObject(createOriginShape(createRules()))

/** Before contexts are merged. */
const preContextRule = createRules()
const contextObject = preContextRule({
  message: 'must be a plain object.',
  example: () => ({ context: { production: { publish: 'dist' } } }),
})
const contextEntryObject = preContextRule({
  message: 'must be a plain object.',
  example: (_value, key) => ({ context: { [key]: { publish: 'dist' } } }),
})

export const PRE_CONTEXT_SCHEMA = z.looseObject({
  context: checked(z.record(z.string(), checked(plainObject, [contextEntryObject, isPlainObj])), [
    contextObject,
    isPlainObj,
  ]).optional(),
})

/** Before normalization. */
const preNormalizeRule = createRules()
const preNormalizeOriginShape = createOriginShape(preNormalizeRule)
const functionsObject = preNormalizeRule({
  message: 'must be an object.',
  example: () => ({
    functions: { external_node_modules: ['module-one', 'module-two'] },
  }),
})
const edgeFunctionsArray = preNormalizeRule({
  message: 'must be an array of objects.',
  example: () => ({
    edge_functions: [
      { path: '/hello', function: 'hello' },
      { path: '/auth', function: 'auth' },
    ],
  }),
})
const databaseObject = preNormalizeRule({
  message: 'must be a plain object.',
  example: () => ({ database: { migrations: { path: 'netlify/database/migrations' } } }),
})
const databaseMigrationsObject = preNormalizeRule({
  message: 'must be a plain object.',
  example: () => ({ database: { migrations: { path: 'netlify/database/migrations' } } }),
})
const serverObject = preNormalizeRule({
  message: 'must be a plain object.',
  example: () => ({ server: { path: '/api/*', size: 'small' } }),
})

export const PRE_NORMALIZE_SCHEMA = z.looseObject({
  ...preNormalizeOriginShape,
  functions: checked(plainObject, [functionsObject, isPlainObj]).optional(),
  edge_functions: checked(arrayOfObjects, [edgeFunctionsArray, isArrayOfObjects]).optional(),
  database: checked(
    z.looseObject({ migrations: checked(plainObject, [databaseMigrationsObject, isPlainObj]).optional() }),
    [databaseObject, isPlainObj],
  ).optional(),
  server: checked(plainObject, [serverObject, isPlainObj]).optional(),
})

const EXAMPLE_PORT = 80

/** After normalization. */
const postNormalizeRule = createRules()
const pluginProperties = validProperties(['package', 'pinned_version', 'inputs'], ['origin'])
const pluginPropertiesRule = postNormalizeRule({
  message: pluginProperties.message,
  example: { plugins: [{ package: 'netlify-plugin-one', inputs: { port: EXAMPLE_PORT } }] },
})
const pluginPackageRequired = postNormalizeRule({
  message: '"package" property is required.',
  example: () => ({ plugins: [{ package: 'netlify-plugin-one' }] }),
})
const pluginPackageString = postNormalizeRule({
  message: 'must be a string.',
  example: () => ({ plugins: [{ package: 'netlify-plugin-one' }] }),
})
// Neither `package@tag|version` nor `git:...`, `github:...`, `https://...` etc. are allowed, but
// local plugins and scoped packages are.
const pluginPackageName = postNormalizeRule({
  message: 'must be a npm package name only.',
  example: () => ({ plugins: [{ package: 'netlify-plugin-one' }] }),
})
const pluginPinnedVersion = postNormalizeRule({
  message: 'must be a string.',
  example: () => ({ plugins: [{ package: 'netlify-plugin-one', pinned_version: '1' }] }),
})
const pluginInputs = postNormalizeRule({
  message: 'must be a plain object.',
  example: () => ({ plugins: [{ package: 'netlify-plugin-one', inputs: { port: EXAMPLE_PORT } }] }),
})
const buildBase = postNormalizeRule({
  message: 'must be a string.',
  example: () => ({ build: { base: 'packages/project' } }),
})
const buildPublish = postNormalizeRule({
  message: 'must be a string.',
  example: () => ({ build: { publish: 'dist' } }),
})
const buildFunctions = postNormalizeRule({
  message: 'must be a string.',
  example: () => ({ build: { functions: 'functions' } }),
})
const buildIgnore = postNormalizeRule({
  message: 'must be a string.',
  example: () => ({ build: { ignore: 'ignore' } }),
})
const buildEdgeFunctions = postNormalizeRule({
  message: 'must be a string.',
  example: () => ({ build: { edge_functions: 'edge-functions' } }),
})
const spaFallback = postNormalizeRule({
  message: 'must be a boolean.',
  example: () => ({ spa_fallback: true }),
})
const functionObject = postNormalizeRule({
  message: 'must be an object.',
  example: (_value, _key, path) => ({
    functions: { [functionName(path)]: { external_node_modules: ['module-one', 'module-two'] } },
  }),
})
const functionDenoImportMap = postNormalizeRule({
  message: 'must be a string.',
  example: (_value, _key, path) => ({
    functions: { [functionName(path)]: { deno_import_map: 'path/to/import_map.json' } },
  }),
})
const functionExternalNodeModules = postNormalizeRule({
  message: 'must be an array of strings.',
  example: (_value, _key, path) => ({
    functions: { [functionName(path)]: { external_node_modules: ['module-one', 'module-two'] } },
  }),
})
const functionIgnoredNodeModules = postNormalizeRule({
  message: 'must be an array of strings.',
  example: (_value, _key, path) => ({
    functions: { [functionName(path)]: { ignored_node_modules: ['module-one', 'module-two'] } },
  }),
})
const functionIncludedFiles = postNormalizeRule({
  message: 'must be an array of strings.',
  example: (_value, _key, path) => ({
    functions: { [functionName(path)]: { included_files: ['directory-one/file1', 'directory-two/**/*.jpg'] } },
  }),
})
const functionNodeBundler = postNormalizeRule({
  message: `must be one of: ${bundlers.join(', ')}`,
  example: (_value, _key, path) => ({
    functions: { [functionName(path)]: { node_bundler: bundlers[0] } },
  }),
})
const functionDirectory = postNormalizeRule({
  message: 'must be defined on the main `functions` object.',
  example: () => ({
    functions: { directory: 'my-functions' },
  }),
})
const functionMemory = postNormalizeRule({
  message: 'must be between 1024 and 4096 MB, as a number (in MB) or a string with a unit (e.g. "2gb").',
  example: (_value, _key, path) => ({
    functions: { [functionName(path)]: { memory: '2gb' } },
  }),
})
const functionRegion = postNormalizeRule({
  message: 'must be a string.',
  example: (_value, _key, path) => ({
    functions: { [functionName(path)]: { region: 'cmh' } },
  }),
})
const functionVcpu = postNormalizeRule({
  message: 'must be a number between 0.5 and 2.',
  example: (_value, _key, path) => ({
    functions: { [functionName(path)]: { vcpu: 1.5 } },
  }),
})
const functionMemoryVcpu = postNormalizeRule({
  message: '"memory" and "vcpu" are mutually exclusive.',
  example: (_value, _key, path) => ({
    functions: { [functionName(path)]: { memory: '2gb' } },
  }),
})
const functionGenerator = postNormalizeRule({
  message: 'must be a string.',
  example: (_value, _key, path) => ({
    functions: { [functionName(path)]: { generator: 'my-framework@1.0.0' } },
  }),
})
const functionSchedule = postNormalizeRule({
  message: 'must be a valid cron expression (see https://ntl.fyi/cron-syntax).',
  example: (_value, _key, path) => ({
    functions: { [functionName(path)]: { schedule: '5 4 * * *' } },
  }),
})
const functionsDirectory = postNormalizeRule({
  message: 'must be a string.',
  ...functionsDirectoryCheck,
  example: () => ({
    functions: { directory: 'my-functions' },
  }),
})
const databaseMigrationsPath = postNormalizeRule({
  message: 'must be a string.',
  example: () => ({ database: { migrations: { path: 'netlify/database/migrations' } } }),
})
const serverProperties = validProperties(SERVER_PROPERTIES, SERVER_INTERNAL_PROPERTIES)
const serverPropertiesRule = postNormalizeRule({
  message: serverProperties.message,
  example: () => ({ server: { path: '/api/*', size: 'small' } }),
})
const serverPath = postNormalizeRule({
  message: 'must be a path starting with "/", or an array of them.',
  example: () => ({ server: { path: ['/api/*', '/auth/callback'] } }),
})
const serverExcludedPath = postNormalizeRule({
  message: 'must be a path starting with "/", or an array of them.',
  example: () => ({ server: { path: '/api/*', excludedPath: ['/api/internal', '/api/admin/*'] } }),
})
const serverGenerator = postNormalizeRule({
  message: 'must be a string.',
  example: () => ({ server: { generator: 'my-framework@1.0.0' } }),
})
const serverIncludedFiles = postNormalizeRule({
  message: 'must be an array of strings.',
  example: () => ({ server: { includedFiles: ['data/**', 'templates/*.html'] } }),
})
// Region and size are lowercased during normalization.
const serverRegion = postNormalizeRule({
  message: `must be one of: ${SERVER_REGIONS.join(', ')}`,
  example: () => ({ server: { region: SERVER_REGIONS[0] } }),
})
const serverSize = postNormalizeRule({
  message: `must be one of: ${SERVER_SIZES.join(', ')}`,
  example: () => ({ server: { size: SERVER_SIZES[0] } }),
})
const serverScaleObject = postNormalizeRule({
  message: 'must be a plain object.',
  example: () => ({ server: { scale: { min: 0, max: 3 } } }),
})
const serverScaleProperties = validProperties(SERVER_SCALE_PROPERTIES, [])
const serverScalePropertiesRule = postNormalizeRule({
  message: serverScaleProperties.message,
  example: () => ({ server: { scale: { min: 0, max: 3 } } }),
})
const serverScaleMin = postNormalizeRule({
  message: 'must be an integer greater than or equal to 0.',
  example: () => ({ server: { scale: { min: 0 } } }),
})
const serverScaleMax = postNormalizeRule({
  message: 'must be an integer greater than or equal to 1.',
  example: () => ({ server: { scale: { max: 3 } } }),
})
const serverScaleOrdered = postNormalizeRule({
  message: 'must have a "min" less than or equal to its "max".',
  example: () => ({ server: { scale: { min: 0, max: 3 } } }),
})
const serverStickySessions = postNormalizeRule({
  message: 'must be a boolean.',
  example: () => ({ server: { stickySessions: true } }),
})
const edgeFunctionsSchema = createEdgeFunctionsSchema(postNormalizeRule)

const pluginSchema = checked(
  z.looseObject({
    package: checked(
      z.string(),
      [pluginPackageString, isString],
      [
        pluginPackageName,
        (value) => {
          const packageName = String(value)
          return (
            packageName.startsWith('.') ||
            packageName.startsWith('/') ||
            validateNpmPackageName(packageName).validForOldPackages
          )
        },
      ],
    ),
    pinned_version: checked(z.string(), [pluginPinnedVersion, isString]).optional(),
    inputs: checked(plainObject, [pluginInputs, isPlainObj]).optional(),
  }),
  [pluginPropertiesRule, pluginProperties.check],
  [pluginPackageRequired, (value) => plugin(value).package !== undefined],
)

const functionProperties = {
  deno_import_map: checked(z.string(), [functionDenoImportMap, isString]).optional(),
  external_node_modules: checked(z.array(z.string()), [functionExternalNodeModules, isArrayOfStrings]).optional(),
  ignored_node_modules: checked(z.array(z.string()), [functionIgnoredNodeModules, isArrayOfStrings]).optional(),
  included_files: checked(z.array(z.string()), [functionIncludedFiles, isArrayOfStrings]).optional(),
  node_bundler: checked(z.enum(bundlers), [
    functionNodeBundler,
    (value) => bundlers.includes(value as (typeof bundlers)[number]),
  ]).optional(),
  memory: checked(z.union([z.number(), z.string()]), [functionMemory, isValidFunctionMemory]).optional(),
  region: checked(z.string(), [functionRegion, isString]).optional(),
  vcpu: checked(z.number(), [
    functionVcpu,
    (value) => typeof value === 'number' && value >= 0.5 && value <= 2,
  ]).optional(),
}

const functionPropertiesSchema = z.looseObject(functionProperties)

const hasMemoryAndVcpu = (value: unknown) =>
  isPlainObj(value) && value['memory'] !== undefined && value['vcpu'] !== undefined

const functionSchema = checked(
  z.looseObject({
    ...functionProperties,
    // Not in `functionProperties`, so an invalid one doesn't hide the memory and vCPU rule, which ranks first.
    generator: checked(z.string(), [functionGenerator, isString]).optional(),
    // The cron parser also accepts falsy values, such as `false`, as no expression, and arrays of
    // predefined names, such as `["@daily"]`.
    schedule: checked(z.unknown(), [functionSchedule, isValidCronExpression]).optional(),
  }),
  [functionObject, isPlainObj],
  // Ranked after the other properties' rules but checked before them, so it only fails when they pass.
  [functionMemoryVcpu, (value) => !hasMemoryAndVcpu(value) || !functionPropertiesSchema.safeParse(value).success],
)

// `functions.*.directory` is only valid on `*`, and that one is moved to `functionsDirectory` during
// normalization, so this needs each function's name.
const functionsSchema = z.record(z.string(), functionSchema).check((ctx) => {
  for (const [name, functionConfig] of Object.entries(ctx.value)) {
    if (
      isPlainObj(functionConfig) &&
      functionConfig['directory'] !== undefined &&
      name !== FUNCTIONS_CONFIG_WILDCARD_ALL
    ) {
      ctx.issues.push(ruleIssue(functionDirectory, functionConfig['directory'], [name, 'directory']))
    }
  }
})

const serverPathsSchema = z.union([z.string(), z.array(z.string())])

const serverSchema = checked(
  z.looseObject({
    path: checked(serverPathsSchema, [serverPath, isServerPaths]).optional(),
    excludedPath: checked(serverPathsSchema, [serverExcludedPath, isServerPaths]).optional(),
    generator: checked(z.string(), [serverGenerator, isString]).optional(),
    includedFiles: checked(z.array(z.string()), [serverIncludedFiles, isArrayOfStrings]).optional(),
    region: checked(z.enum(SERVER_REGIONS), [
      serverRegion,
      (value) => SERVER_REGIONS.includes(value as (typeof SERVER_REGIONS)[number]),
    ]).optional(),
    size: checked(z.enum(SERVER_SIZES), [
      serverSize,
      (value) => SERVER_SIZES.includes(value as (typeof SERVER_SIZES)[number]),
    ]).optional(),
    scale: checked(
      z.looseObject({
        min: checked(z.number(), [serverScaleMin, isScaleMin]).optional(),
        max: checked(z.number(), [serverScaleMax, isScaleMax]).optional(),
      }),
      [serverScaleObject, isPlainObj],
      [serverScalePropertiesRule, serverScaleProperties.check],
      [serverScaleOrdered, isServerScaleOrdered],
    ).optional(),
    stickySessions: checked(z.boolean(), [serverStickySessions, isBoolean]).optional(),
  }),
  [serverPropertiesRule, serverProperties.check],
)

export const POST_NORMALIZE_SCHEMA = z.looseObject({
  plugins: z.array(pluginSchema).optional(),
  build: z
    .looseObject({
      base: checked(z.string(), [buildBase, isString]).optional(),
      publish: checked(z.string(), [buildPublish, isString]).optional(),
      functions: checked(z.string(), [buildFunctions, isString]).optional(),
      ignore: checked(z.string(), [buildIgnore, isString]).optional(),
      edge_functions: checked(z.string(), [buildEdgeFunctions, isString]).optional(),
    })
    .optional(),
  spa_fallback: checked(z.boolean(), [spaFallback, isBoolean]).optional(),
  functions: functionsSchema.optional(),
  functionsDirectory: checked(z.string(), [functionsDirectory, isString]).optional(),
  database: z
    .looseObject({
      migrations: z
        .looseObject({ path: checked(z.string(), [databaseMigrationsPath, isString]).optional() })
        .optional(),
    })
    .optional(),
  server: serverSchema.optional(),
  edge_functions: edgeFunctionsSchema.optional(),
})

export type CaseCheckedConfig = z.output<typeof PRE_CASE_NORMALIZE_SCHEMA>
export type SourceCheckedConfig = z.output<typeof PRE_MERGE_SCHEMA>
export type ContextCheckedConfig = z.output<typeof PRE_CONTEXT_SCHEMA>
export type MergeCheckedConfig = z.output<typeof PRE_NORMALIZE_SCHEMA>
