import { readFile } from 'node:fs/promises'

import type { NetlifyAPI } from '@netlify/api'

import type { ResolvedOptions } from './options.js'
import type { Config } from './types.js'

// Reading or parsing `cachedConfigPath` fails with the raw error, which is not a user error.
export const readCachedConfig = async function ({
  cachedConfig,
  cachedConfigPath,
}: ResolvedOptions): Promise<Config | undefined> {
  const rawCachedConfig = await readRawCachedConfig(cachedConfig, cachedConfigPath)
  if (rawCachedConfig === undefined) {
    return undefined
  }
  // A previous result of this package, trusted as is.
  return rawCachedConfig as Config
}

// The binary uses `cachedConfigPath`, since a large config could exceed the command line length limit.
const readRawCachedConfig = async function (
  cachedConfig: unknown,
  cachedConfigPath: string | undefined,
): Promise<unknown> {
  if (cachedConfig !== undefined) {
    return cachedConfig
  }
  if (cachedConfigPath === undefined) {
    return undefined
  }
  return JSON.parse(await readFile(cachedConfigPath, 'utf8'))
}

export const getCachedResult = function (
  cached: Config,
  options: ResolvedOptions,
  api: NetlifyAPI | undefined,
): Config {
  // QUIRK: a cached `token` and `logs` win, so this call's buffered logs are not returned.
  return { token: options.token, ...cached, api }
}
