import { isPlainObj } from './utils/is_plain_obj.js'
import { isDefined } from './utils/remove_falsy.js'

export const bundlers = ['esbuild', 'nft', 'zisi', 'none']
export const WILDCARD_ALL = '*'

// Removing the legacy `functions` from the `build` block.
// Looking for a default directory in the `functions` block, separating it
// from the rest of the configuration if it exists.
export const normalizeFunctionsProps = function (
  { functions: v1FunctionsDirectory, ...build },
  { [WILDCARD_ALL]: wildcardProps, ...functions },
) {
  const functionsA = Object.entries(functions).reduce(normalizeFunctionsProp, { [WILDCARD_ALL]: wildcardProps })
  const { directory: functionsDirectory, functions: functionsB } = extractFunctionsDirectory(functionsA)
  const functionsDirectoryProps = getFunctionsDirectoryProps({ functionsDirectory, v1FunctionsDirectory })
  return { build, functions: functionsB, functionsDirectoryProps }
}

// Normalizes a functions configuration object, so that the first level of keys
// represents function expressions mapped to a configuration object.
//
// Example input:
// {
//   "external_node_modules": ["one"],
//   "my-function": { "external_node_modules": ["two"] }
// }
//
// Example output:
// {
//   "*": { "external_node_modules": ["one"] },
//   "my-function": { "external_node_modules": ["two"] }
// }
// If `prop` is one of `configProperties``, we might be dealing with a
// top-level property (i.e. one that targets all functions). We consider
// that to be the case if the value is an object where all keys are also
// config properties. If not, it's simply a function with the same name
// as one of the config properties.
const normalizeFunctionsProp = (functions, [propName, propValue]) =>
  isTopLevelFunctionsProp(propName, propValue)
    ? { ...functions, [WILDCARD_ALL]: { [propName]: propValue, ...functions[WILDCARD_ALL] } }
    : { ...functions, [propName]: propValue }

// Whether `functions.<propName>` is a property for all functions, rather than
// the configuration of a function with that name. Configuration mutations
// share it, so they put the value where normalization would.
export const isTopLevelFunctionsProp = (propName, propValue) => isConfigProperty(propName) && !isConfigLeaf(propValue)

const isConfigLeaf = (functionConfig) =>
  isPlainObj(functionConfig) && Object.keys(functionConfig).every(isConfigProperty)

const isConfigProperty = (propName) => FUNCTION_CONFIG_PROPERTIES.has(propName)

export const FUNCTION_CONFIG_PROPERTIES = new Set([
  'deno_import_map',
  'directory',
  'external_node_modules',
  // Only the Frameworks API can set it, which `CONFIG_FILE_VALIDATIONS` enforces.
  'generator',
  'ignored_node_modules',
  'included_files',
  'memory',
  'node_bundler',
  'region',
  'schedule',
  'vcpu',
])

// Takes a functions configuration object and looks for the functions directory
// definition, returning it under the `directory` key. The rest of the config
// object is returned under the `functions` key.
const extractFunctionsDirectory = ({ [WILDCARD_ALL]: { directory, ...wildcardFunctionsConfig }, ...functions }) => ({
  directory,
  functions: { ...functions, [WILDCARD_ALL]: wildcardFunctionsConfig },
})

const getFunctionsDirectoryProps = ({ functionsDirectory, v1FunctionsDirectory }) => {
  if (isDefined(functionsDirectory)) {
    return {
      functionsDirectory,
      functionsDirectoryOrigin: 'config',
    }
  }

  if (isDefined(v1FunctionsDirectory)) {
    return {
      functionsDirectory: v1FunctionsDirectory,
      functionsDirectoryOrigin: 'config-v1',
    }
  }

  return {}
}
