import { EVENTS, applyMutations } from '@netlify/config'
import * as fc from 'fast-check'
import { expect, test } from 'vitest'

import { getPath, isPlainObject, type Path } from './helpers.js'

interface Mutation {
  keys: Path
  value: unknown
  event: string
}

// Loosely typed so the properties don't depend on types the rewrite changes.
const apply = applyMutations as unknown as (inlineConfig: unknown, mutations: Mutation[]) => unknown

const BUILD_EVENTS = EVENTS as readonly string[]

// A sample of the mutable properties, including wildcards (`build.environment.*`, `functions.*.*`).
const mutableKeys = fc.oneof(
  fc.constantFrom<Path>(
    ['build', 'command'],
    ['build', 'publish'],
    ['build', 'environment'],
    ['build', 'processing', 'css', 'minify'],
    ['edge_functions'],
    ['headers'],
    ['images', 'remote_images'],
    ['redirects'],
    ['server', 'generator'],
    ['server', 'region'],
  ),
  fc.stringMatching(/^[A-Z_]{1,6}$/).map((name): Path => ['build', 'environment', name]),
  fc.stringMatching(/^[a-z]{1,6}$/).map((name): Path => ['functions', name, 'included_files']),
)

const inlineConfig = fc.dictionary(fc.constantFrom('build', 'functions', 'redirects', 'other'), fc.jsonValue(), {
  maxKeys: 3,
})

const isPrefix = (prefix: Path, path: Path) =>
  prefix.length <= path.length && prefix.every((key, index) => key === path[index])

const overlaps = (path: Path, other: Path) => isPrefix(path, other) || isPrefix(other, path)

// Paths to every value in `value`, recursing into non-empty objects.
const leaves = (value: unknown, path: Path = []): [Path, unknown][] =>
  isPlainObject(value) && Object.keys(value).length !== 0
    ? Object.entries(value).flatMap(([key, child]) => leaves(child, [...path, key]))
    : [[path, value]]

test('A mutation is readable at its path unless a later one overlaps it, and the rest of the config is kept', () => {
  const mutation = fc.record({ keys: mutableKeys, value: fc.jsonValue(), event: fc.constant('onPreBuild') })
  fc.assert(
    fc.property(inlineConfig, fc.array(mutation, { minLength: 1, maxLength: 5 }), (config, mutations) => {
      const result = apply(config, mutations)
      mutations.forEach(({ keys, value }, index) => {
        const overlapped = mutations.slice(index + 1).some((later) => overlaps(later.keys, keys))
        if (!overlapped) expect(getPath(result, keys)).toEqual(value)
      })
      for (const [path, value] of leaves(config)) {
        if (!mutations.some(({ keys }) => overlaps(keys, path))) expect(getPath(result, path)).toEqual(value)
      }
    }),
  )
})

test('Mutations never modify their arguments, and none at all return the config itself', () => {
  const mutation = fc.record({ keys: mutableKeys, value: fc.jsonValue(), event: fc.constant('onPreBuild') })
  fc.assert(
    fc.property(inlineConfig, fc.array(mutation, { maxLength: 3 }), (config, mutations) => {
      const copies = structuredClone({ config, mutations })
      const result = apply(config, mutations)
      expect({ config, mutations }).toEqual(copies)
      if (mutations.length === 0) expect(result).toBe(config)
    }),
  )
})

const MUTABLE_ROOTS = new Set([
  'build',
  'dev',
  'edge_functions',
  'functions',
  'headers',
  'images',
  'redirects',
  'server',
  'spa_fallback',
])

const readOnlyKeys = fc.oneof(
  // A dotted key such as `build.command` is a mutable prop name. `Object.prototype` names matched as mutable before the
  // rewrite.
  fc
    .tuple(
      fc.string({ minLength: 1 }).filter((root) => !MUTABLE_ROOTS.has(root) && !root.includes('.') && !(root in {})),
      fc.array(
        fc.string({ minLength: 1 }).filter((key) => !(key in {})),
        { maxLength: 2 },
      ),
    )
    .map(([root, rest]): Path => [root, ...rest]),
  fc.constantFrom<Path>(['build', 'base'], ['plugins'], ['context'], ['functionsDirectory']),
)

test('Mutating a property outside the mutable ones is a user error', () => {
  fc.assert(
    fc.property(readOnlyKeys, fc.jsonValue(), (keys, value) => {
      const error = catchError(() => apply({}, [{ keys, value, event: 'onPreBuild' }]))
      expect(error.message).toBe(`"netlifyConfig.${keys.join('.')}" is read-only.`)
      expect(error.customErrorInfo).toEqual({ type: 'resolveConfig' })
    }),
  )
})

test('Array-valued properties can only be replaced whole', () => {
  const root = fc.constantFrom('edge_functions', 'headers', 'redirects')
  fc.assert(
    fc.property(root, fc.nat(), fc.jsonValue(), (arrayRoot, index, value) => {
      const error = catchError(() => apply({}, [{ keys: [arrayRoot, index], value, event: 'onPreBuild' }]))
      expect(error.message).toBe(`"netlifyConfig.${arrayRoot}.*" is read-only.`)
    }),
  )
})

const isAccepted = (keys: Path, event: string) => {
  try {
    apply({}, [{ keys, value: 'value', event }])
    return true
  } catch {
    return false
  }
}

test('Events outside EVENTS, such as dev events, never reject a mutable build property', () => {
  const event = fc.oneof(
    fc.constantFrom('onPreDev', 'onDev'),
    fc.string().filter((name) => !BUILD_EVENTS.includes(name)),
  )
  fc.assert(
    fc.property(mutableKeys, event, (keys, name) => {
      expect(isAccepted(keys, name)).toBe(true)
    }),
  )
})

const catchError = (run: () => unknown) => {
  try {
    run()
  } catch (error) {
    return error as Error & { customErrorInfo?: unknown }
  }
  throw new Error('Expected an error')
}

// The function configuration properties, which `functions.<property>` sets for every function.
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

const EXISTING_FUNCTIONS = { '*': { existing_property: true }, 'existing-function': { region: 'cmh' } }

test('A functions.<name> mutation applies to every function when <name> is a function property and the value is not an object, and otherwise names a function', () => {
  // Too short to be one of `EXISTING_FUNCTIONS`' names.
  const name = fc.oneof(fc.constantFrom(...FUNCTION_PROPERTIES), fc.stringMatching(/^[a-z][a-z0-9_-]{0,8}$/))
  fc.assert(
    fc.property(name, fc.jsonValue(), (functionName, value) => {
      const result = apply({ functions: EXISTING_FUNCTIONS }, [
        { keys: ['functions', functionName], value, event: 'onBuild' },
      ])
      const forEveryFunction = FUNCTION_PROPERTIES.includes(functionName) && !isPlainObject(value)
      expect(getPath(result, ['functions', '*', functionName])).toEqual(forEveryFunction ? value : undefined)
      expect(getPath(result, ['functions', functionName])).toEqual(forEveryFunction ? undefined : value)
      expect(getPath(result, ['functions', '*', 'existing_property'])).toBe(true)
      expect(getPath(result, ['functions', 'existing-function'])).toEqual(EXISTING_FUNCTIONS['existing-function'])
    }),
  )
})
