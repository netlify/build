import { mergeConfigs } from '@netlify/config'
import * as fc from 'fast-check'
import { expect, test } from 'vitest'

import { getPath, isPlainObject, type Path } from './helpers.js'

// Loosely typed so the properties don't depend on types the rewrite changes.
const merge = mergeConfigs as unknown as (
  configs: unknown[],
  options?: { concatenateArrays?: boolean },
) => { build?: unknown; plugins?: unknown; redirects?: unknown }

const key = fc.constantFrom('a', 'b', 'c')
const scalar = fc.oneof(fc.string({ maxLength: 3 }), fc.integer(), fc.boolean())
// Items without `package`, so not plugin-like: these arrays are replaced rather than merged by package.
const array = fc.array(fc.oneof(scalar, fc.dictionary(key, scalar, { maxKeys: 2 })), { maxLength: 3 })

const { value } = fc.letrec<{ value: unknown; object: Record<string, unknown> }>((tie) => ({
  value: fc.oneof({ depthSize: 'small' }, scalar, array, fc.constant(null), tie('object')),
  object: fc.dictionary(key, tie('value'), { maxKeys: 3 }),
}))

// `null` and `undefined` directly at the top level or in `build` are stripped before merging.
const stripped = fc.oneof({ weight: 4, arbitrary: value }, fc.constant(null), fc.constant(undefined))
const config = fc
  .tuple(
    fc.dictionary(fc.constantFrom('a', 'b', 'redirects'), stripped, { maxKeys: 3 }),
    fc.option(fc.dictionary(key, stripped, { maxKeys: 3 }), { nil: undefined }),
  )
  .map(([top, build]) => (build === undefined ? top : { ...top, build }))

const isStripped = (path: Path, value: unknown) =>
  (value === undefined || value === null) && (path.length === 1 || (path.length === 2 && path[0] === 'build'))

// Paths to the values a config sets, stopping wherever merging replaces instead of recursing.
const leaves = (value: unknown, path: Path = []): [Path, unknown][] => {
  if (!isPlainObject(value)) return [[path, value]]
  return Object.entries(value).flatMap(([childKey, child]) => {
    const childPath = [...path, childKey]
    if (isStripped(childPath, child)) return []
    // An empty object sets nothing: merging into an existing object keeps it.
    if (isPlainObject(child) && Object.keys(child).length === 0) return []
    return leaves(child, childPath)
  })
}

// Whether `later` sets `path` or replaces one of its ancestors.
const overrides = (later: unknown, path: Path) =>
  path.some((_, index) => {
    const prefix = path.slice(0, index + 1)
    const value = getPath(later, prefix)
    if (value === undefined || isStripped(prefix, value)) return false
    return prefix.length === path.length || !isPlainObject(value)
  })

// The values the configs set, each from the last config that sets it.
const lastValues = (configs: unknown[]) =>
  configs.flatMap((source, index) =>
    leaves(source).filter(([path]) => !configs.slice(index + 1).some((later) => overrides(later, path))),
  )

test('Every value comes from the last config that sets it', () => {
  fc.assert(
    fc.property(fc.array(config, { minLength: 2, maxLength: 4 }), (configs) => {
      const merged = merge(configs)
      for (const [path, expected] of lastValues(configs)) {
        expect(getPath(merged, path)).toEqual(expected)
      }
    }),
  )
})

test('The merged config always has a build object, and the inputs are left untouched', () => {
  fc.assert(
    fc.property(fc.array(config, { minLength: 1, maxLength: 3 }), (configs) => {
      const copies = structuredClone(configs)
      expect(isPlainObject(merge(configs).build)).toBe(true)
      expect(configs).toEqual(copies)
    }),
  )
})

test('With concatenateArrays, later arrays come first, at any depth and including plugins', () => {
  const items = fc.array(fc.oneof(scalar, fc.record({ package: fc.constantFrom('a', 'b') })), { maxLength: 3 })
  const paths: Path[] = [['redirects'], ['plugins'], ['build', 'list'], ['functions', 'name', 'list']]
  fc.assert(
    fc.property(fc.array(fc.tuple(items, items, items, items), { minLength: 1, maxLength: 4 }), (arrays) => {
      const configs = arrays.map(([redirects, plugins, buildList, functionList]) => ({
        redirects,
        plugins,
        build: { list: buildList },
        functions: { name: { list: functionList } },
      }))
      const merged = merge(configs, { concatenateArrays: true })
      for (const path of paths) {
        expect(getPath(merged, path)).toEqual(configs.toReversed().flatMap((source) => getPath(source, path)))
      }
    }),
  )
})

interface Plugin {
  package: string
  origin?: string
  inputs?: Record<string, unknown>
}

const plugin: fc.Arbitrary<Plugin> = fc.record(
  {
    package: fc.constantFrom('one', 'two', 'three'),
    origin: fc.constantFrom('ui', 'config', 'inline'),
    inputs: fc.dictionary(key, value, { maxKeys: 3 }),
  },
  { requiredKeys: ['package'] },
)
// Each source lists a package at most once: duplicates within one source are a validation error.
const plugins = fc.uniqueArray(plugin, { selector: ({ package: packageName }) => packageName, maxLength: 3 })

test('Plugins are merged by package, in order of first appearance, later ones winning', () => {
  fc.assert(
    fc.property(fc.array(plugins, { minLength: 1, maxLength: 4 }), (pluginLists) => {
      const merged = merge(pluginLists.map((list) => ({ plugins: list }))).plugins as Plugin[]
      const all = pluginLists.flat()

      expect(merged.map(({ package: packageName }) => packageName)).toEqual([
        ...new Set(all.map(({ package: packageName }) => packageName)),
      ])
      for (const mergedPlugin of merged) {
        const sources = all.filter(({ package: packageName }) => packageName === mergedPlugin.package)
        for (const [path, expected] of lastValues(sources)) {
          expect(getPath(mergedPlugin, path)).toEqual(expected)
        }
      }
    }),
  )
})
