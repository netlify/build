// Writes the JSON schema of `netlify.toml`, published as `@netlify/config/schema.json`, from the properties' schemas.

import { writeFile } from 'fs/promises'

import * as z from 'zod'

// Runs after `tsc`, on the compiled properties.
import {
  build,
  database,
  edgeFunctions,
  FUNCTION_PROPERTIES,
  functionConfig,
  getMeta,
  JSON_METADATA,
  type JsonSchema,
  plugins,
  server,
  spaFallback,
  stringOrStrings,
} from '../lib/schema.js'

// Zod copies the metadata into the JSON schema, except `id`, which names a definition.
const withJson = <Schema extends z.ZodType>(schema: Schema, json: JsonSchema & { id?: string }): Schema => {
  JSON_METADATA.add(schema as z.ZodType, json)
  return schema
}

const describe = <Schema extends z.ZodType>(schema: Schema, description: string, id?: string): Schema =>
  withJson(schema, { description, ...(id !== undefined && { id }) })

// A function named after a functions property would be read as that property.
const namedFunction = z.intersection(functionConfig, z.looseObject({ directory: z.never().optional() }))

const fileFunctions = describe(
  z.intersection(
    functionConfig,
    z
      .looseObject({
        '*': functionConfig.optional(),
        ...Object.fromEntries(FUNCTION_PROPERTIES.map((property) => [property, z.unknown().optional()])),
      })
      .catchall(namedFunction),
  ),
  'Optional, custom configuration for Netlify Functions. Settings at the top of `[functions]` apply to all functions in your project, and you can filter them by function name, including using glob patterns, as in `[functions."api_*"]`. If a function matches several configuration blocks containing one of these properties, the values are concatenated. See https://docs.netlify.com/build/configure-builds/file-based-configuration/#functions.',
  'functions',
)

const { base, command, edge_functions: edgeFunctionsDirectory, environment, functions, ignore, publish } = build.shape

const contextConfig = describe(
  z
    .looseObject({
      base,
      build,
      command,
      database,
      edge_functions: describe(
        z.union([edgeFunctionsDirectory, edgeFunctions]),
        'A string sets the edge functions directory for this context, as `build.edge_functions` does. An array of tables declares edge functions for this context, as `[[edge_functions]]` does.',
      ),
      environment,
      functions: describe(
        z.union([functions, fileFunctions]),
        'A string sets the functions directory for this context, as `build.functions` does. A table sets functions settings for this context, as `[functions]` does.',
      ),
      ignore,
      plugins,
      publish,
      server,
    })
    .partial(),
  'Settings for this deploy context or branch. Build settings can be set directly, as in `[context.production]`, or under `build`.',
  'contextConfig',
)

const header = withJson(
  z.looseObject({
    for: describe(
      z.string(),
      'The path or URL where the headers will be added. Paths can contain wildcards (`*`), which match any character, and placeholders (`:placeholder`), which can only be used at the start of a path segment and match any character except `/`.',
    ),
    values: describe(
      z.record(z.string(), stringOrStrings()),
      'A map of values to add to the response headers. Multi-value headers are expressed with multi-line strings.',
    ).optional(),
  }),
  { id: 'header' },
)

const redirect = withJson(
  z
    .looseObject({
      conditions: describe(
        z
          .looseObject({
            Country: describe(stringOrStrings(), 'ISO 3166-1 alpha-2 country codes to match, based on GeoIP data.'),
            Language: describe(
              stringOrStrings(),
              "Standard browser language identification codes, and locale codes that combine language and country, to match against the browser's language configuration.",
            ),
            Role: describe(
              stringOrStrings(),
              'Roles to match, as authorized by Netlify Identity or any authentication provider that supports JSON Web Tokens (JWT).',
            ),
          })
          .partial(),
        'Conditions to match the redirect, including country, role, and cookie presence conditions.',
      ),
      force: describe(z.boolean(), 'Whether to override any existing content in the path or not; `false` by default.'),
      from: describe(
        z.string(),
        'The case-sensitive path you want to redirect. Special characters must be url-encoded.',
      ),
      headers: describe(z.record(z.string(), z.string()), 'Additional request headers to send in proxy redirects.'),
      query: describe(
        z.record(z.string(), z.string()),
        'Query string parameters required to match the redirect, each mapped to a placeholder such as `:path`.',
      ),
      rate_limit: describe(
        z.looseObject({}),
        'Rate limit for requests that match the redirect, set with `window_limit`, `window_size` (in seconds, at most 180) and `aggregate_by` (`ip`, `domain` or both). See https://docs.netlify.com/manage/security/secure-access-to-sites/rate-limiting/#set-limits-for-redirects.',
      ),
      signed: describe(z.string(), 'Name of an environment variable for signed proxy redirects.'),
      status: describe(z.int(), 'The HTTP status code you want to use in that redirect; `301` by default.'),
      to: describe(z.string(), 'The URL or path you want to redirect to. Special characters must be url-encoded.'),
    })
    .partial(),
  { id: 'redirect', anyOf: [{ required: ['from'] }, { required: ['origin'] }] },
)

const configFile = describe(
  z
    .looseObject({
      $schema: describe(
        z.string(),
        'URL of the JSON schema that describes this file, which editors use to validate it and suggest properties. Netlify does not use it.',
      ),
      build,
      context: describe(
        z.record(z.string(), contextConfig),
        'Settings that apply to a kind of deploy. Any property in `[context.production]`, `[context.deploy-preview]`, `[context.branch-deploy]`, or `[context.dev]` will override less specific contexts, and any property in `[context.branchname]`, for a given branchname, is the most specific. A branch name that ends in `*` matches branches by prefix. See https://docs.netlify.com/build/configure-builds/file-based-configuration/#deploy-contexts.',
      ),
      database,
      dev: describe(
        z.looseObject({}),
        "Optional configuration for Netlify Dev, the local development environment. Note that `[dev]` doesn't run in the Bash shell, so you won't be able to use Bash-compatible syntax with the command. To set environment variables for local development, use `[context.dev.environment]` instead. See https://docs.netlify.com/build/configure-builds/file-based-configuration/#netlify-dev.",
      ),
      edge_functions: edgeFunctions,
      functions: fileFunctions,
      headers: describe(
        z.array(header),
        'Custom headers. By default, headers set in the `netlify.toml` are global for all builds and cannot be scoped for specific branches or deploy contexts. See https://docs.netlify.com/manage/routing/headers/.',
      ),
      images: describe(
        z
          .looseObject({
            remote_images: describe(
              z.array(z.string()),
              "Allowed domains for remote source images, as an array of regex. In the regex, escape literal dots (`\\.`); forward slashes don't need escaping.",
            ),
          })
          .partial(),
        'Settings for Netlify Image CDN. See https://docs.netlify.com/build/image-cdn/overview/.',
      ),
      plugins,
      redirects: describe(
        z.array(redirect),
        'Redirect and rewrite rules. Redirects are global for all builds and do not get scoped to deploy contexts. See https://docs.netlify.com/manage/routing/redirects/overview/#syntax-for-the-netlify-configuration-file.',
      ),
      server,
      spa_fallback: spaFallback,
    })
    .partial(),
  'Configuration for a Netlify project, set in the `netlify.toml` file, which specifies how Netlify builds and deploys your site. See https://docs.netlify.com/build/configure-builds/file-based-configuration/.',
)

// Keeps only `description`, then adds `keywords`.
const replaceKeywords = (jsonSchema: JsonSchema, keywords: JsonSchema) => {
  for (const key of Object.keys(jsonSchema)) {
    if (key !== 'description') {
      // eslint-disable-next-line @typescript-eslint/no-dynamic-delete
      delete jsonSchema[key]
    }
  }
  Object.assign(jsonSchema, keywords)
}

// Constraints that rules add, like mutually exclusive properties, join any keyword already set.
const addConstraint = (jsonSchema: JsonSchema, constraint: JsonSchema) => {
  for (const [key, value] of Object.entries(constraint)) {
    if (key in jsonSchema) {
      jsonSchema['allOf'] = [...((jsonSchema['allOf'] as unknown[] | undefined) ?? []), { [key]: value }]
    } else {
      jsonSchema[key] = value
    }
  }
}

const override = ({ zodSchema, jsonSchema }: { zodSchema: unknown; jsonSchema: JsonSchema }) => {
  const meta = getMeta(zodSchema as z.ZodType)
  if (meta === undefined) {
    return
  }

  if (meta.json !== undefined) {
    replaceKeywords(jsonSchema, meta.json)
  }

  for (const rule of meta.rules ?? []) {
    if (rule.json !== undefined) {
      addConstraint(jsonSchema, rule.json)
    }
  }
}

const isEmpty = (value: unknown): boolean =>
  typeof value === 'object' && value !== null && !Array.isArray(value) && Object.keys(value).length === 0

// Removes what Zod adds that says nothing: bounds of safe integers, schemas that accept anything where that's the
// default, and wrappers around a single reference. Descriptions come first, for readers.
const simplify = (value: unknown): unknown => {
  if (Array.isArray(value)) {
    return value.map(simplify)
  }

  if (typeof value !== 'object' || value === null) {
    return value
  }

  const object = Object.fromEntries(
    Object.entries(value)
      .filter(
        ([key, child]) =>
          !(key === 'maximum' && child === Number.MAX_SAFE_INTEGER) &&
          !(key === 'minimum' && child === Number.MIN_SAFE_INTEGER) &&
          !(key === 'propertyNames' && JSON.stringify(child) === '{"type":"string"}') &&
          !((key === 'additionalProperties' || key === 'properties') && isEmpty(child)),
      )
      .map(([key, child]) => [key, simplify(child)]),
  )
  const { allOf, description, ...rest } = object as { allOf?: unknown[]; description?: string }
  if (allOf?.length === 1 && description === undefined && Object.keys(rest).length === 0) {
    return allOf[0]
  }
  return description === undefined ? object : { description, ...object }
}

const getJsonSchema = (): JsonSchema => {
  const { definitions, ...schema } = simplify(
    z.toJSONSchema(configFile, { target: 'draft-07', io: 'input', metadata: JSON_METADATA, override }),
  ) as JsonSchema
  return {
    $schema: schema['$schema'],
    $id: 'https://open-api.netlify.com/netlify.schema.json',
    title: 'Netlify configuration',
    ...schema,
    definitions,
  }
}

await writeFile(new URL('../schema.json', import.meta.url), `${JSON.stringify(getJsonSchema(), null, 2)}\n`)
