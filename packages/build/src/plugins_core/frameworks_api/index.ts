import { promises as fs } from 'node:fs'
import { dirname, resolve } from 'node:path'

import { mergeConfigs } from '@netlify/config'

import type { NetlifyConfig } from '../../index.js'
import { getConfigMutations } from '../../plugins/child/diff.js'
import { getErrorMessage } from '../../utils/errors.js'
import { DEPLOY_CONFIG_DIST_PATH, FRAMEWORKS_API_SKEW_PROTECTION_PATH } from '../../utils/frameworks_api.js'
import { useFrameworkServer } from '../functions/server_entry.js'
import { CoreStep, CoreStepFunction } from '../types.js'

import { loadSkewProtectionConfig } from './skew_protection.js'
import { filterConfig, loadConfigFile } from './util.js'

// The properties that can be set using this API. Each element represents a
// path using dot-notation — e.g. `["build", "functions"]` represents the
// `build.functions` property.
const ALLOWED_PROPERTIES = [
  ['build', 'functions'],
  ['build', 'publish'],
  ['edge_functions'],
  ['functions', '*'],
  ['functions', '*', '*'],
  ['headers'],
  ['images', 'remote_images'],
  ['redirects'],
  ['server', 'excludedPath'],
  ['server', 'generator'],
  ['server', 'includedFiles'],
  ['server', 'path'],
  ['server', 'region'],
  ['server', 'scale', 'max'],
  ['server', 'scale', 'min'],
  ['server', 'size'],
  ['spa_fallback'],
]

// For array properties, any values set in this API will be merged with the
// main configuration file in such a way that user-defined values always take
// precedence. The exception are these properties that let frameworks set
// values that should be evaluated before any user-defined values. They use
// a special notation where `redirects!` represents "forced redirects", etc.
const OVERRIDE_PROPERTIES = new Set(['redirects!'])

// Looks for a skew protection configuration file. If found, the file is loaded
// and validated against the schema, throwing a build error if validation
// fails. If valid, the contents are written to the deploy config file.
const handleSkewProtection = async (buildDir: string, packagePath?: string) => {
  const inputPath = resolve(buildDir, packagePath ?? '', FRAMEWORKS_API_SKEW_PROTECTION_PATH)
  const outputPath = resolve(buildDir, packagePath ?? '', DEPLOY_CONFIG_DIST_PATH)

  const skewProtectionConfig = await loadSkewProtectionConfig(inputPath)
  if (!skewProtectionConfig) {
    return
  }

  const deployConfig = {
    skew_protection: skewProtectionConfig,
  }

  try {
    await fs.mkdir(dirname(outputPath), { recursive: true })
    await fs.writeFile(outputPath, JSON.stringify(deployConfig))
  } catch (error) {
    throw new Error('Failed to process skew protection configuration', { cause: error })
  }
}

const coreStep: CoreStepFunction = async function ({
  buildDir,
  featureFlags,
  netlifyConfig,
  packagePath,
  systemLog = () => {
    // no-op
  },
}) {
  await handleSkewProtection(buildDir, packagePath)
  let config: Record<string, unknown> | undefined

  try {
    config = await loadConfigFile(buildDir, packagePath)
  } catch (err) {
    // `loadConfigFile()` only throws `Error` instances, so this is their `message`
    systemLog(`Failed to read Frameworks API: ${getErrorMessage(err)}`)

    throw new Error('An error occurred while processing the platform configuration defined by your framework')
  }

  if (!config) {
    return {}
  }

  const configOverrides: Record<string, unknown> = {}

  for (const key in config) {
    // If the key uses the special notation for defining mutations that should
    // take precedence over user-defined properties, extract the canonical
    // property and set it on a different object.
    if (OVERRIDE_PROPERTIES.has(key)) {
      const canonicalKey = key.slice(0, -1)

      configOverrides[canonicalKey] = config[key]
    }
  }

  const regularConfig = Object.fromEntries(Object.entries(config).filter(([key]) => !OVERRIDE_PROPERTIES.has(key)))

  // Filtering out any properties that can't be mutated using this API.
  const { server, ...filteredConfig } = filterConfig(regularConfig, [], ALLOWED_PROPERTIES, systemLog)

  // Merging the config extracted from the API with the initial config.
  // `mergeConfigs()` returns a plain object: this one is `netlifyConfig` with the framework's values merged in.
  const newConfig = mergeConfigs([filteredConfig, netlifyConfig, configOverrides], {
    concatenateArrays: true,
  }) as Partial<NetlifyConfig>

  if (server !== undefined && !useFrameworkServer(featureFlags)) {
    systemLog('Discarding server config from the Frameworks API because framework servers are off')
  } else if (server !== undefined) {
    // Each server setting in the user's config replaces the framework's, arrays
    // such as `path` included.
    const { server: mergedServer } = mergeConfigs([
      { server },
      { server: netlifyConfig.server },
    ]) as Partial<NetlifyConfig>

    if (mergedServer !== undefined) {
      newConfig.server = mergedServer

      // We replace `scale` as a whole, so `min` and `max` come from the same source.
      if (netlifyConfig.server?.scale !== undefined) {
        newConfig.server.scale = netlifyConfig.server.scale
      }
    }
  }

  // Diffing the initial and the new configs to compute the mutations (what
  // changed between them).
  const configMutations = getConfigMutations(netlifyConfig, newConfig, applyDeployConfig.event)

  return {
    configMutations,
    configMutationsOrigin: 'the Frameworks API',
  }
}

export const applyDeployConfig: CoreStep = {
  event: 'onBuild',
  coreStep,
  coreStepId: 'frameworks_api_config',
  coreStepName: 'Applying configuration from Frameworks API',
  coreStepDescription: () => '',
  quiet: true,
}
