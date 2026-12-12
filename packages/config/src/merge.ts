import deepmerge from 'deepmerge'

import { isDefined } from './normalize_values.js'
import { isPlainObj } from './utils/is_plain_obj.js'

type PluginLike = Record<PropertyKey, unknown> & { package: string }

/**
 * Deep-merge configurations, later ones winning. `null` and `undefined` at the top level and
 * directly in `build` are ignored, and the result always has `build`.
 */
export const mergeConfigs = function <T extends Record<string, unknown>>(
  configs: readonly T[],
  { concatenateArrays = false }: { concatenateArrays?: boolean } = {},
): T {
  const options: deepmerge.Options = concatenateArrays
    ? { arrayMerge: concatenateLaterFirst }
    : { arrayMerge: replaceArray, customMerge: mergePluginsProperty }
  // deepmerge only types its result as `object`. The inputs merged are typed as the input type,
  // which is unvalidated anyway.
  return deepmerge.all(configs.map(removeNullProperties), options) as T
}

const removeNullProperties = function ({ build, ...config }: Record<string, unknown>): Record<string, unknown> {
  return removeNull({ ...config, build: isPlainObj(build) ? removeNull(build) : {} })
}

const removeNull = (object: Record<string, unknown>): Record<string, unknown> =>
  Object.fromEntries(Object.entries(object).filter(([, value]) => isDefined(value)))

const replaceArray = (_target: unknown[], source: unknown[]): unknown[] => source

const concatenateLaterFirst = (target: unknown[], source: unknown[]): unknown[] => [...source, ...target]

// Called only when both configs have the key. Arrays inside plugins, e.g. in `inputs`, are replaced.
const mergePluginsProperty = (key: string) => (key === 'plugins' ? mergePluginLists : undefined)

// An empty array qualifies, so a later `plugins: []` does not clear earlier plugins.
const mergePluginLists = function (target: unknown, source: unknown): unknown {
  return isPluginList(target) && isPluginList(source)
    ? mergePlugins(target, source)
    : // deepmerge takes any `target`, despite its types.
      deepmerge(target as object, source as object, { arrayMerge: replaceArray })
}

const isPluginList = (value: unknown): value is PluginLike[] => Array.isArray(value) && value.every(isPluginLike)

const isPluginLike = (value: unknown): value is PluginLike => isPlainObj(value) && typeof value['package'] === 'string'

const mergePlugins = function (pluginsA: PluginLike[], pluginsB: PluginLike[]): Record<string, unknown>[] {
  return groupByPackage([...pluginsA, ...pluginsB]).map((plugins) =>
    plugins.reduce<Record<string, unknown>>(
      (merged, plugin) => deepmerge<Record<string, unknown>>(merged, plugin, { arrayMerge: replaceArray }),
      {},
    ),
  )
}

const groupByPackage = function (plugins: PluginLike[]): PluginLike[][] {
  const groups = new Map<string, PluginLike[]>()
  for (const plugin of plugins) {
    groups.set(plugin.package, [...(groups.get(plugin.package) ?? []), plugin])
  }
  return [...groups.values()]
}
