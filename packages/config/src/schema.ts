import { CronExpressionParser } from 'cron-parser'
import validateNpmPackageName from 'validate-npm-package-name'
import * as z from 'zod'

import { isPlainObj } from './utils/is_plain_obj.js'

// Each configuration property, defined once. Its schema gives its type (`types.ts`) and its part of the JSON schema of
// `netlify.toml` (`scripts/build_schema.ts`), and its rules give the validation and its error messages (`validate/rules.ts`).

export type PathSegment = string | number

/** Valid configuration to show in an error message, given the path of the invalid property. */
type Example = (path: PathSegment[]) => Record<string, unknown>

/** Validation stages before normalization (SPEC §10.1). Other rules are checked after it. */
export type EarlyStage = 'beforeCaseNormalization' | 'source' | 'merged'

export type JsonSchema = Record<string, unknown>

/** A check on a property, and the error reported when it fails. Absent properties always pass. */
export interface PropertyRule {
  message: string
  example: Example
  /** Defaults to the property's schema: only its type for an object, or an array of objects. */
  check?: (value: unknown) => boolean
  /** Checked once this sibling property and its children are, instead of before this property's children. */
  after?: string
  stage?: EarlyStage
  /** The same constraint in the JSON schema, where the schema's type doesn't express it. */
  json?: JsonSchema
}

interface PropertyMeta {
  /** Shown by editors that use the JSON schema. */
  description?: string
  /** Checked in order, after the parent's rules and before the children's. */
  rules?: readonly PropertyRule[]
  /** Replaces the JSON schema the type gives, e.g. for values in any case, or `{ not: {} }` where `netlify.toml` can't set it. */
  json?: JsonSchema
  /** Name of the JSON schema definition, for values used in several places. */
  id?: string
  /** Shown instead of the property path in error messages. */
  propertyName?: string
  /** Reshapes the invalid configuration shown in error messages. */
  formatInvalid?: (invalid: unknown) => unknown
}

const PROPERTIES = z.registry<PropertyMeta>()

// Read by `z.toJSONSchema()`, which copies every key of the metadata into the JSON schema.
export const JSON_METADATA = z.registry<JsonSchema & { id?: string; description?: string }>()

const define = <Schema extends z.ZodType>(schema: Schema, meta: PropertyMeta): Schema => {
  const { id, description } = meta
  PROPERTIES.add(schema as z.ZodType, meta)
  JSON_METADATA.add(schema as z.ZodType, {
    ...(id !== undefined && { id }),
    ...(description !== undefined && { description }),
  })
  return schema
}

export const getMeta = (schema: z.ZodType): PropertyMeta | undefined => PROPERTIES.get(schema)

export const unwrapOptional = (schema: z.ZodType): z.ZodType =>
  schema instanceof z.ZodOptional ? unwrapOptional(schema.unwrap() as z.ZodType) : schema

const isString = (value: unknown): value is string => typeof value === 'string'

const checkObject =
  (check: (object: Record<PropertyKey, unknown>) => boolean) =>
  (value: unknown): boolean =>
    isPlainObj(value) && check(value)

const hasOnlyProperties = (object: Record<PropertyKey, unknown>, properties: readonly string[]): boolean =>
  Object.keys(object).every((key) => properties.includes(key))

export const unknownPropertiesMessage = (properties: readonly string[]): string =>
  `has unknown properties. Valid properties are:\n${properties.map((property) => `  - ${property}`).join('\n')}`

/** Rejects properties outside `allowed`, and lists `listed` in the message. */
const onlyProperties = (listed: readonly string[], example: Example, allowed = listed): PropertyRule => ({
  message: unknownPropertiesMessage(listed),
  example,
  check: checkObject((object) => hasOnlyProperties(object, allowed)),
})

const requiredProperty = (property: string, example: Example): PropertyRule => ({
  message: `"${property}" property is required.`,
  example,
  check: checkObject((object) => object[property] !== undefined),
})

const exclusiveProperties = (first: string, second: string, example: Example, after?: string): PropertyRule => ({
  message: `"${first}" and "${second}" are mutually exclusive.`,
  example,
  check: (value) => !(isPlainObj(value) && value[first] !== undefined && value[second] !== undefined),
  ...(after !== undefined && { after }),
  json: { not: { required: [first, second] } },
})

// JSON schema patterns can't be case-insensitive.
const anyCasePattern = (values: readonly string[]): string => {
  const anyCase = (char: string) =>
    char.toLowerCase() === char.toUpperCase() ? char : `[${char.toLowerCase()}${char.toUpperCase()}]`
  return `^(?:${values.map((value) => Array.from(value, anyCase).join('')).join('|')})$`
}

const anyCaseEnum = (values: readonly string[]): JsonSchema => ({
  type: 'string',
  pattern: anyCasePattern(values),
  examples: values,
})

const FRAMEWORKS_ONLY =
  "Reserved for frameworks, which set it through the Frameworks API. It can't be set in `netlify.toml`."

const generator = (example: Example) =>
  define(z.string(), {
    description: FRAMEWORKS_ONLY,
    json: { not: {} },
    rules: [{ message: 'must be a string.', example }],
  })

export const stringOrStrings = () => z.union([z.string(), z.array(z.string())])

// Build settings

const buildExample = () => ({ build: { command: 'npm run build' } })

const buildProperties = {
  base: define(z.string(), {
    description:
      'Directory where Netlify checks for dependency management files such as `package.json` or `.nvmrc`, installs dependencies, and runs your build command. If not set, the base directory defaults to the root of the repository.',
    rules: [{ message: 'must be a string.', example: () => ({ build: { base: 'packages/project' } }) }],
  }),
  command: define(z.string(), {
    description:
      'The command to run to build your site if you are using a static site generator or other build tool. For example, `npm run build`. The build command runs in the Bash shell, allowing you to add Bash-compatible syntax to the command.',
    // Checked in each source, since contexts and options override it.
    rules: [{ message: 'must be a string', example: buildExample, stage: 'source' }],
  }),
  publish: define(z.string(), {
    description:
      'Directory that contains the deploy-ready HTML files and assets generated by the build. The directory is relative to the base directory, which is root by default (`/`).',
    rules: [{ message: 'must be a string.', example: () => ({ build: { publish: 'dist' } }) }],
  }),
  ignore: define(z.string(), {
    description:
      'A Node.js or Bash command that runs from the base directory and determines whether or not the site needs rebuilding. An exit code of `1` indicates the contents have changed and the build process continues as usual. An exit code of `0` indicates that there are no changes and the build should stop.',
    rules: [{ message: 'must be a string.', example: () => ({ build: { ignore: 'ignore' } }) }],
  }),
  edge_functions: define(z.string(), {
    description:
      "Custom edge functions directory, as an absolute path relative to the site's base directory. The default edge functions directory is `YOUR_BASE_DIRECTORY/netlify/edge-functions`.",
    rules: [{ message: 'must be a string.', example: () => ({ build: { edge_functions: 'edge-functions' } }) }],
  }),
  // Not checked: values are coerced to strings.
  environment: define(z.record(z.string(), z.union([z.string(), z.number(), z.boolean()])), {
    description:
      'Build environment variables. We recommend that you use the Netlify UI instead, to avoid storing sensitive values in your repository.',
  }),
  // Not checked: normalization always moves it to `functionsDirectory`.
  functions: define(z.string(), {
    description:
      'Directory that contains function files and optional subdirectories for organizing function files. The functions directory is relative to the base directory. `functions.directory` takes precedence over this setting.',
  }),
}

export const build = define(z.looseObject(buildProperties).partial(), {
  id: 'build',
  description:
    'Build settings. Settings for the `[build]` key are global and are applied to all deploy contexts unless overridden by a context-specific setting.',
  rules: [{ message: 'must be a plain object.', example: buildExample, stage: 'beforeCaseNormalization' }],
})

// Plugins

const pluginExample = () => ({ plugins: [{ package: 'netlify-plugin-one' }] })
const pluginInputsExample = () => ({ plugins: [{ package: 'netlify-plugin-one', inputs: { port: 80 } }] })

// Local plugins are paths. Others may not include a version or a URI scheme, but may have a scope.
const isPackageName = (value: unknown): boolean =>
  isString(value) &&
  (value.startsWith('.') || value.startsWith('/') || validateNpmPackageName(value).validForOldPackages)

const pluginProperties = {
  package: define(z.string(), {
    description:
      "For a plugin installed from npm, the npm package name of the plugin. For a local plugin, the absolute path to a directory containing the plugin's `index.js` and `manifest.yml` files. The `package` value for a local plugin must start with `.` or `/`.",
    rules: [
      { message: 'must be a string.', example: pluginExample },
      {
        message: 'must be a npm package name only.',
        example: pluginExample,
        check: isPackageName,
        // Approximates the npm name rules.
        json: { pattern: '^(?:[./].*|(?:@[^@/\\s:]+/)?[^@/\\s:]+)$' },
      },
    ],
  }),
  pinned_version: define(z.string(), {
    description:
      'Major version of the plugin to use, such as `"1"`. When not set, Netlify pins the major version automatically.',
    rules: [
      {
        message: 'must be a string.',
        example: () => ({ plugins: [{ package: 'netlify-plugin-one', pinned_version: '1' }] }),
      },
    ],
  }),
  inputs: define(z.record(z.string(), z.unknown()), {
    description:
      'Custom settings that the plugin author may specify as required or available for configuring the plugin.',
    rules: [{ message: 'must be a plain object.', example: pluginInputsExample }],
  }),
}

export const plugin = define(z.strictObject(pluginProperties).partial().extend({ package: pluginProperties.package }), {
  rules: [
    // `origin` is set by an older `@netlify/build`, so it's allowed, but not in `netlify.toml`.
    onlyProperties(Object.keys(pluginProperties), pluginInputsExample, [...Object.keys(pluginProperties), 'origin']),
    requiredProperty('package', pluginExample),
  ],
})

export const plugins = define(z.array(plugin), {
  id: 'plugins',
  description:
    'Build plugins, which extend the functionality of the build process. See https://docs.netlify.com/extend/install-and-use/build-plugins/#file-based-installation.',
  rules: [
    {
      message: 'must be an array of objects.',
      example: () => ({ plugins: [{ package: 'netlify-plugin-one' }, { package: 'netlify-plugin-two' }] }),
      stage: 'source',
    },
  ],
})

// Functions

/** An example for `functions.<name>.*`, where `<name>` is `*` for top-level `[functions]` properties. */
const functionExample = (path: PathSegment[], functionConfig: Record<string, unknown>) => ({
  functions: { [String(path[1])]: functionConfig },
})

const functionsDirectoryExample = () => ({ functions: { directory: 'my-functions' } })

const NODE_BUNDLERS = ['esbuild', 'nft', 'zisi', 'none'] as const

const FUNCTION_MEMORY_PATTERN = /^(\d+(?:\.\d+)?)\s*(mb|gb)?$/i
const FUNCTION_MEMORY_MIN_MB = 1024
const FUNCTION_MEMORY_MAX_MB = 4096

const parseMegabytes = (value: string): number => {
  const match = FUNCTION_MEMORY_PATTERN.exec(value.trim())
  if (match === null) {
    return Number.NaN
  }

  const [, amount = '', unit = ''] = match
  return Number.parseFloat(amount) * (unit.toLowerCase() === 'gb' ? 1024 : 1)
}

const isFunctionMemory = (value: unknown): boolean => {
  const megabytes = isString(value) ? parseMegabytes(value) : value
  return (
    typeof megabytes === 'number' &&
    Number.isInteger(megabytes) &&
    megabytes >= FUNCTION_MEMORY_MIN_MB &&
    megabytes <= FUNCTION_MEMORY_MAX_MB
  )
}

const isCronExpression = (value: unknown): boolean => {
  try {
    // The parser takes any value: it accepts falsy ones, and arrays of predefined names such as `["@daily"]`.
    CronExpressionParser.parse(value as string)
    return true
  } catch {
    return false
  }
}

const functionProperties = {
  deno_import_map: define(z.string(), {
    description:
      'Path to an import map file for edge functions, which maps module URLs to names so you can use module names in your import statements.',
    rules: [
      {
        message: 'must be a string.',
        example: (path) => functionExample(path, { deno_import_map: 'path/to/import_map.json' }),
      },
    ],
  }),
  external_node_modules: define(z.array(z.string()), {
    description:
      "List of Node.js modules that are copied to the bundled artifact without adjusting their source or references during the bundling process; only applies when `node_bundler` is set to `esbuild`. This property helps handle dependencies that can't be inlined, such as modules with native add-ons.",
    rules: [
      {
        message: 'must be an array of strings.',
        example: (path) => functionExample(path, { external_node_modules: ['module-one', 'module-two'] }),
      },
    ],
  }),
  ignored_node_modules: define(z.array(z.string()), {
    description: 'List of Node.js modules to leave out of the function bundle.',
    rules: [
      {
        message: 'must be an array of strings.',
        example: (path) => functionExample(path, { ignored_node_modules: ['module-one', 'module-two'] }),
      },
    ],
  }),
  included_files: define(z.array(z.string()), {
    description:
      'List of additional paths to include in the function bundle. Although our build system includes statically referenced files (like `require("./some-file.js")`) by default, `included_files` lets you specify additional files or directories and reference them dynamically in function code. You can use `*` to match any character or prefix an entry with `!` to exclude files. Paths are absolute paths relative to the base directory.',
    rules: [
      {
        message: 'must be an array of strings.',
        example: (path) => functionExample(path, { included_files: ['directory-one/file1', 'directory-two/**/*.jpg'] }),
      },
    ],
  }),
  node_bundler: define(z.enum(NODE_BUNDLERS), {
    description:
      'Function bundling method used in @netlify/zip-it-and-ship-it. `esbuild` leverages esbuild to bundle functions, resulting in shorter bundling times and smaller artifacts, and TypeScript functions always use it. `zisi` is the default function bundling method for JavaScript functions.',
    rules: [
      {
        message: `must be one of: ${NODE_BUNDLERS.join(', ')}`,
        example: (path) => functionExample(path, { node_bundler: NODE_BUNDLERS[0] }),
      },
    ],
  }),
  // Normalization moves `functions['*'].directory` to `functionsDirectory`, so any `directory` left is misplaced.
  directory: define(z.string(), {
    description:
      'Custom absolute path to your functions. The default location is `YOUR_BASE_DIRECTORY/netlify/functions`.',
    rules: [
      {
        message: 'must be defined on the main `functions` object.',
        example: functionsDirectoryExample,
        check: () => false,
      },
    ],
  }),
  memory: define(z.union([z.number(), z.string()]), {
    description:
      'Memory for the function, as a number of megabytes or a human-friendly string with a unit (`"2gb"`, `"1024mb"`, case-insensitive). Allowed range: 1024 to 4096 MB. Memory and vCPU scale together, and the two are mutually exclusive; set one, not both.',
    rules: [
      {
        message: 'must be between 1024 and 4096 MB, as a number (in MB) or a string with a unit (e.g. "2gb").',
        example: (path) => functionExample(path, { memory: '2gb' }),
        check: isFunctionMemory,
      },
    ],
    // Fractional gigabytes are accepted even when not a whole number of megabytes, which the rule rejects.
    json: {
      anyOf: [
        { type: 'integer', minimum: FUNCTION_MEMORY_MIN_MB, maximum: FUNCTION_MEMORY_MAX_MB },
        {
          type: 'string',
          pattern:
            '^\\s*(?:(?:102[4-9]|10[3-9]\\d|1[1-9]\\d{2}|[23]\\d{3}|40[0-8]\\d|409[0-6])(?:\\.0+)?\\s*(?:[mM][bB])?|(?:[1-3](?:\\.\\d+)?|4(?:\\.0+)?)\\s*[gG][bB])\\s*$',
        },
      ],
    },
  }),
  region: define(z.string(), {
    description:
      'Region the function runs in, identified by airport code, such as `dub`. The function-level region takes precedence over the site-level region set in the UI.',
    rules: [{ message: 'must be a string.', example: (path) => functionExample(path, { region: 'cmh' }) }],
  }),
  vcpu: define(z.number().min(0.5).max(2), {
    description:
      'vCPUs for the function, as a number between 0.5 and 2.0. Memory and vCPU scale together, and the two are mutually exclusive; set one, not both.',
    rules: [
      { message: 'must be a number between 0.5 and 2.', example: (path) => functionExample(path, { vcpu: 1.5 }) },
    ],
  }),
  generator: generator((path) => functionExample(path, { generator: 'my-framework@1.0.0' })),
  // The cron parser accepts more than strings, but the JSON schema only lists them.
  schedule: define(z.unknown(), {
    description:
      'Cron expression for a scheduled function, in the format used by tools like crontab, executed according to the UTC timezone. For example, `0 0 * * *` runs every day at midnight UTC, and can also be written as `@daily`. The `@reboot` and `@annually` extensions are not supported.',
    rules: [
      {
        message: 'must be a valid cron expression (see https://ntl.fyi/cron-syntax).',
        example: (path) => functionExample(path, { schedule: '5 4 * * *' }),
        check: isCronExpression,
      },
    ],
    json: { type: 'string' },
  }),
}

export const FUNCTION_PROPERTIES: readonly string[] = Object.keys(functionProperties)

export const functionConfig = define(z.looseObject(functionProperties).partial(), {
  id: 'functionConfig',
  rules: [
    {
      message: 'must be an object.',
      example: (path) => functionExample(path, { external_node_modules: ['module-one', 'module-two'] }),
    },
    exclusiveProperties('memory', 'vcpu', (path) => functionExample(path, { memory: '2gb' }), 'vcpu'),
  ],
})

/** Function configurations by name, with `*` for every function, as normalization leaves them. */
export const functions = define(z.record(z.string(), functionConfig), {
  rules: [
    {
      message: 'must be an object.',
      example: () => ({ functions: { external_node_modules: ['module-one', 'module-two'] } }),
      stage: 'merged',
    },
  ],
})

// Users set it as `functions.directory`, which normalization moves here.
export const functionsDirectory = define(z.string(), {
  rules: [{ message: 'must be a string.', example: functionsDirectoryExample }],
  propertyName: 'functions.directory',
  formatInvalid: (invalid) => ({
    functions: { directory: isPlainObj(invalid) ? invalid['functionsDirectory'] : undefined },
  }),
})

// Edge functions

export const edgeFunctionExample = () => ({ edge_functions: [{ path: '/hello', function: 'hello' }] })

const CACHE_VALUES = ['manual', 'off'] as const
const METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'] as const

const isMethod = (value: unknown): boolean =>
  isString(value) && (METHODS as readonly string[]).includes(value.toUpperCase())

const isHeaders = (value: unknown): boolean =>
  isPlainObj(value) &&
  Object.values(value).every((headerValue) => typeof headerValue === 'boolean' || isString(headerValue))

const edgeFunctionProperties = {
  path: define(z.string(), {
    description:
      '`URLPattern` expression on which paths to run the edge function. Must start with `/`, for example `path = "/*"`.',
    rules: [
      { message: 'must be a string.', example: edgeFunctionExample },
      {
        message: 'must be a valid path.',
        example: edgeFunctionExample,
        check: (path) => isString(path) && path.startsWith('/'),
        after: 'generator',
        json: { pattern: '^/' },
      },
    ],
  }),
  excludedPath: define(stringOrStrings(), {
    description:
      'Optional `URLPattern` exclusion to limit the routes matched by `path`. Accepts a single string or an array of strings.',
    rules: [
      {
        message: 'must be a string or array of strings.',
        example: () => ({
          edge_functions: [{ path: '/products/*', excludedPath: ['/products/*.jpg'], function: 'customise' }],
        }),
      },
    ],
  }),
  pattern: define(z.string(), {
    description: 'Alternative to the `path` property that allows for regex path matching.',
    rules: [
      {
        message: 'must be a string.',
        example: () => ({ edge_functions: [{ pattern: '/hello/(.*)', function: 'hello' }] }),
      },
    ],
  }),
  excludedPattern: define(stringOrStrings(), {
    description:
      'Optional regex exclusion to limit the routes matched by `pattern`. Accepts a single regex or an array of regex.',
    rules: [
      {
        message: 'must be a string or array of strings.',
        example: () => ({
          edge_functions: [
            { path: '/products/(.*)', excludedPattern: ['^/products/(.*)\\.jpg$'], function: 'customise' },
          ],
        }),
      },
    ],
  }),
  function: define(z.string(), {
    description: "Name of the edge function you're configuring.",
    rules: [{ message: 'must be a string.', example: edgeFunctionExample }],
  }),
  name: define(z.string(), {
    description: 'Human-friendly name of the edge function.',
    rules: [
      {
        message: 'must be a string.',
        example: () => ({ edge_functions: [{ path: '/hello', function: 'hello', name: 'Hello' }] }),
      },
    ],
  }),
  generator: generator(() => ({
    edge_functions: [{ path: '/hello', function: 'hello', generator: 'package-name@1.2.3' }],
  })),
  cache: define(z.enum(CACHE_VALUES), {
    description: 'Optional setting to opt in to response caching, by setting it to `manual`.',
    rules: [
      {
        message: `must be one of: ${CACHE_VALUES.join(', ')}`,
        example: () => ({ edge_functions: [{ cache: CACHE_VALUES[0], path: '/hello', function: 'hello' }] }),
      },
    ],
  }),
  /** HTTP method names, matched case-insensitively. */
  method: define(stringOrStrings(), {
    description: 'Optional HTTP methods that should run the edge function. Accepts a string or an array of strings.',
    rules: [
      {
        message: `must be one of or array of: ${METHODS.join(', ')}`,
        example: () => ({ edge_functions: [{ method: ['PUT', 'DELETE'], path: '/hello', function: 'hello' }] }),
        check: (method) => isMethod(method) || (Array.isArray(method) && method.length !== 0 && method.every(isMethod)),
      },
    ],
    json: {
      anyOf: [anyCaseEnum(METHODS), { type: 'array', minItems: 1, items: anyCaseEnum(METHODS) }],
    },
  }),
  header: define(z.record(z.string(), z.union([z.string(), z.boolean()])), {
    description:
      'Optional conditions on HTTP headers that must be met for the edge function to run. Each key is the name of an HTTP header, and the value is `true` to match only if the header is present in the request, `false` to match only if it is not present, or a string to match only if the header value matches the regular expression represented in the string.',
    rules: [
      {
        message: 'must be an object with string keys and boolean or string values.',
        example: () => ({
          edge_functions: [
            {
              path: '/hello',
              function: 'hello',
              header: {
                'x-must-be-present': true,
                'x-must-not-be-present': false,
                'x-must-match-value': '^(value1|value2)$',
              },
            },
          ],
        }),
        check: isHeaders,
      },
    ],
  }),
}

/** Properties users may set, in the order error messages list them. */
export const EDGE_FUNCTION_USER_PROPERTIES = [
  'path',
  'excludedPath',
  'pattern',
  'excludedPattern',
  'function',
  'cache',
  'method',
  'header',
  'name',
] as const satisfies readonly (keyof typeof edgeFunctionProperties)[]

export const edgeFunction = define(
  z.strictObject(edgeFunctionProperties).partial().extend({ function: edgeFunctionProperties.function }),
  {
    id: 'edgeFunction',
    rules: [
      onlyProperties([...EDGE_FUNCTION_USER_PROPERTIES, 'generator'], edgeFunctionExample),
      {
        message: 'either "path" or "pattern" is required.',
        example: edgeFunctionExample,
        check: checkObject(
          (edgeFunction) => edgeFunction['path'] !== undefined || edgeFunction['pattern'] !== undefined,
        ),
        json: { anyOf: [{ required: ['path'] }, { required: ['pattern'] }] },
      },
      exclusiveProperties('path', 'pattern', edgeFunctionExample),
      exclusiveProperties('excludedPath', 'excludedPattern', () => ({
        edge_functions: [{ path: '/hello/*', function: 'hello', excludedPath: '/hello/no' }],
      })),
      requiredProperty('function', edgeFunctionExample),
    ],
  },
)

export const edgeFunctions = define(z.array(edgeFunction), {
  id: 'edgeFunctions',
  description:
    'Edge function declarations. Declaring edge functions in `netlify.toml` instead of inline in the function file lets you run multiple edge functions on the same path and customize the order they run in. See https://docs.netlify.com/build/edge-functions/declarations/#declare-edge-functions-in-netlifytoml.',
  rules: [
    {
      message: 'must be an array of objects.',
      example: () => ({
        edge_functions: [
          { path: '/hello', function: 'hello' },
          { path: '/auth', function: 'auth' },
        ],
      }),
      stage: 'merged',
    },
  ],
})

// Database

const databaseExample = () => ({ database: { migrations: { path: 'netlify/database/migrations' } } })

export const database = define(
  z
    .looseObject({
      migrations: define(
        z
          .looseObject({
            path: define(z.string(), {
              description:
                'Directory with the migrations that Netlify applies automatically. Defaults to `netlify/database/migrations`.',
              rules: [{ message: 'must be a string.', example: databaseExample }],
            }),
          })
          .partial(),
        {
          description: "Settings for Netlify Database's native migration system.",
          rules: [{ message: 'must be a plain object.', example: databaseExample, stage: 'merged' }],
        },
      ),
    })
    .partial(),
  {
    id: 'database',
    description: 'Settings for Netlify Database.',
    rules: [{ message: 'must be a plain object.', example: databaseExample, stage: 'merged' }],
  },
)

// Server

export const serverExample = () => ({ server: { path: '/api/*', size: 'small' } })
const serverScaleExample = () => ({ server: { scale: { min: 0, max: 3 } } })

const SERVER_REGIONS = ['cmh', 'fra'] as const
const SERVER_SIZES = ['small', 'medium', 'large'] as const

const isIntegerFrom =
  (min: number) =>
  (value: unknown): value is number =>
    typeof value === 'number' && Number.isInteger(value) && value >= min

const serverPaths = (description: string, example: Example) =>
  define(z.union([z.string().startsWith('/'), z.array(z.string().startsWith('/'))]), {
    description,
    rules: [{ message: 'must be a path starting with "/", or an array of them.', example }],
  })

const serverScaleProperties = {
  min: define(z.int().min(0), {
    description:
      'The number of instances that keep running at all times, regardless of traffic. Defaults to `0`, so your server scales to zero when nothing is using it.',
    // Unlike `z.int()`, accepts integers beyond `Number.MAX_SAFE_INTEGER`.
    rules: [
      {
        message: 'must be an integer greater than or equal to 0.',
        example: () => ({ server: { scale: { min: 0 } } }),
        check: isIntegerFrom(0),
      },
    ],
  }),
  max: define(z.int().min(1), {
    description: 'The most instances that run at once. Defaults to the highest your plan allows.',
    rules: [
      {
        message: 'must be an integer greater than or equal to 1.',
        example: () => ({ server: { scale: { max: 3 } } }),
        check: isIntegerFrom(1),
      },
    ],
  }),
}

const serverProperties = {
  path: serverPaths(
    'One or more URL paths that the server handles. Paths must begin with a forward slash, and use the same syntax as function paths. Defaults to `/*`, which is every path that nothing else on your project handles.',
    () => ({ server: { path: ['/api/*', '/auth/callback'] } }),
  ),
  excludedPath: serverPaths(
    "One or more URL paths that the server doesn't handle, using the same syntax as `path`. Requests for them go on to the rest of your project as if the server didn't exist.",
    () => ({ server: { path: '/api/*', excludedPath: ['/api/internal', '/api/admin/*'] } }),
  ),
  generator: generator(() => ({ server: { generator: 'my-framework@1.0.0' } })),
  includedFiles: define(z.array(z.string()), {
    description:
      "Glob patterns for additional files to include in the server's bundle, such as data files your server reads at runtime. In `netlify.toml`, they're relative to your project's base directory. If the entry file also sets `includedFiles`, its patterns replace these.",
    rules: [
      {
        message: 'must be an array of strings.',
        example: () => ({ server: { includedFiles: ['data/**', 'templates/*.html'] } }),
      },
    ],
  }),
  // Normalization lowercases `region` and `size`.
  region: define(z.enum(SERVER_REGIONS), {
    description:
      'Airport code of the region the server runs in: `cmh` for US East (Ohio) or `fra` for EU (Frankfurt). Defaults to `cmh`.',
    rules: [
      {
        message: `must be one of: ${SERVER_REGIONS.join(', ')}`,
        example: () => ({ server: { region: SERVER_REGIONS[0] } }),
      },
    ],
    json: anyCaseEnum(SERVER_REGIONS),
  }),
  size: define(z.enum(SERVER_SIZES), {
    description:
      'Size of the instances the server runs on: `small` (1 GB of memory, 1 shared vCPU), `medium` (2 GB, 1 vCPU) or `large` (4 GB, 2 vCPUs). Defaults to `small`.',
    rules: [
      { message: `must be one of: ${SERVER_SIZES.join(', ')}`, example: () => ({ server: { size: SERVER_SIZES[0] } }) },
    ],
    json: anyCaseEnum(SERVER_SIZES),
  }),
  scale: define(z.strictObject(serverScaleProperties).partial(), {
    description:
      'How many instances your server runs. Netlify starts and stops instances as traffic changes, within these bounds.',
    rules: [
      { message: 'must be a plain object.', example: serverScaleExample },
      onlyProperties(Object.keys(serverScaleProperties), serverScaleExample),
      {
        message: 'must have a "min" less than or equal to its "max".',
        example: serverScaleExample,
        check: checkObject(({ min, max }) => typeof min !== 'number' || typeof max !== 'number' || min <= max),
        after: 'max',
      },
    ],
  }),
  stickySessions: define(z.boolean(), {
    description:
      "Whether we send a visitor's requests back to the instance that served them last, if it's available. Defaults to `false`.",
    rules: [{ message: 'must be a boolean.', example: () => ({ server: { stickySessions: true } }) }],
  }),
}

/** A Netlify Server, configured in `[server]`. */
export const server = define(z.strictObject(serverProperties).partial(), {
  id: 'server',
  description:
    "Settings for your project's Netlify Server. If your entry file also sets a property, the entry file takes precedence.",
  rules: [
    { message: 'must be a plain object.', example: serverExample, stage: 'merged' },
    onlyProperties(
      Object.keys(serverProperties)
        .filter((key) => key !== 'generator')
        .toSorted(),
      serverExample,
      Object.keys(serverProperties),
    ),
  ],
})

export const spaFallback = define(z.boolean(), {
  description:
    'Whether to add a catch-all rule that rewrites every path to `/index.html` with a `200` status, for single-page apps that handle routing internally. It is not added if a rule for `/*` already exists.',
  rules: [{ message: 'must be a boolean.', example: () => ({ spa_fallback: true }) }],
})

/**
 * The configuration as normalization leaves it, in the order its rules are checked (SPEC §10.3). Properties without
 * rules, such as `headers`, are left out.
 */
export const normalizedConfig = z.looseObject({
  plugins,
  build,
  spa_fallback: spaFallback,
  functions,
  functionsDirectory,
  database,
  server,
  edge_functions: edgeFunctions,
})
