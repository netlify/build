export type FeatureFlags = Record<string, boolean>

// From CLI `--featureFlags=a,b,c` to programmatic `{ a: true, b: true, c: true }`
export const normalizeCliFeatureFlags = function (cliFeatureFlags: string): FeatureFlags {
  return cliFeatureFlags
    .split(',')
    .filter(isNotEmpty)
    .map(getFeatureFlag)
    .reduce<FeatureFlags>((featureFlags, featureFlag) => Object.assign(featureFlags, featureFlag), {})
}

const isNotEmpty = function (name: string): boolean {
  return name.trim() !== ''
}

const getFeatureFlag = function (name: string): FeatureFlags {
  return { [name]: true }
}

// Default values for feature flags
export const DEFAULT_FEATURE_FLAGS: FeatureFlags = {
  buildbot_zisi_trace_nft: false,
  netlify_build_updated_plugin_compatibility: false,
  netlify_build_plugin_system_log: false,
  edge_bundler_generate_tarball: false,
  netlify_build_server_entry: false,
  netlify_build_server_standalone: false,
  netlify_build_framework_server: false,
}
