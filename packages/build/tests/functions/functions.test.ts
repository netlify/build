import { existsSync } from 'fs'
import { mkdir, readdir, rm, stat, writeFile } from 'fs/promises'
import { dirname, join, resolve } from 'path'
import { fileURLToPath } from 'url'

import { Fixture, normalizeOutput, removeDir, getTempName, unzipFile } from '@netlify/testing'
import type { FunctionResult, FunctionsManifest, ServerManifest } from '@netlify/zip-it-and-ship-it'
import semver from 'semver'
import { expect, test, vi } from 'vitest'

import { trackBundleResults } from '../../lib/log/messages/core_steps.js'
import * as serverStep from '../../lib/plugins_core/server/index.js'
import { importJsonFile } from '../../lib/utils/json.js'
import { pathExists } from '../../lib/utils/path_exists.js'

const FIXTURES_DIR = fileURLToPath(new URL('fixtures', import.meta.url))
const SERVER_ARCHIVE = 'server.tgz'
const SERVER_PUBLISH_DIR = join('.netlify', 'server-publish')

interface FunctionMetadata {
  bootstrap_version: string
  branch: string
  version: number
}

test('Functions: missing source directory', async () => {
  const output = await new Fixture(import.meta.url, './fixtures/missing').runWithBuild()
  expect(normalizeOutput(output)).toMatchSnapshot()
})

test('Functions: must not be a regular file', async () => {
  const output = await new Fixture(import.meta.url, './fixtures/regular_file').runWithBuild()
  expect(normalizeOutput(output)).toMatchSnapshot()
})

test('Functions: can be a symbolic link', async () => {
  const output = await new Fixture(import.meta.url, './fixtures/symlink').runWithBuild()
  expect(normalizeOutput(output)).toMatchSnapshot()
})

test('Functions: default directory', async () => {
  const output = await new Fixture(import.meta.url, './fixtures/default').runWithBuild()
  expect(normalizeOutput(output)).toMatchSnapshot()
})

test('Functions: simple setup', async () => {
  await removeDir(`${FIXTURES_DIR}/simple/.netlify/functions/`)
  const output = await new Fixture(import.meta.url, './fixtures/simple').runWithBuild()
  expect(normalizeOutput(output)).toMatchSnapshot()
})

test('Functions: no functions', async () => {
  const output = await new Fixture(import.meta.url, './fixtures/none').runWithBuild()
  expect(normalizeOutput(output)).toMatchSnapshot()
})

test('Functions: invalid package.json', async () => {
  const packageJsonPath = `${FIXTURES_DIR}/functions_package_json_invalid/package.json`
  // We need to create that file during tests. Otherwise, ESLint fails when
  // detecting an invalid *.json file.
  await writeFile(packageJsonPath, '{{}')
  try {
    const output = await new Fixture(import.meta.url, './fixtures/functions_package_json_invalid').runWithBuild()
    // This shape of this error can change with different Node.js versions.
    expect(output).toContain('in JSON at position 1')
  } finally {
    await rm(packageJsonPath, { force: true, recursive: true, maxRetries: 10 })
  }
})

test('Functions: --functionsDistDir', async () => {
  const functionsDistDir = getTempName()
  try {
    const output = await new Fixture(import.meta.url, './fixtures/simple')
      .withFlags({ mode: 'buildbot', functionsDistDir })
      .runWithBuild()
    expect(normalizeOutput(output)).toMatchSnapshot()
    expect(existsSync(functionsDistDir)).toBe(true)
    const files = await readdir(functionsDistDir)
    // We're expecting two files: the function ZIP and the manifest.
    expect(files).toHaveLength(2)
  } finally {
    await removeDir(functionsDistDir)
  }
})

test('Functions: custom path on scheduled function', async () => {
  const output = await new Fixture(import.meta.url, './fixtures/custom_path_scheduled').runWithBuild()
  expect(output).toContain('Scheduled functions must not specify a custom path.')
})

test('Functions: custom path on event-triggered function', async () => {
  const output = await new Fixture(import.meta.url, './fixtures/custom_path_event_triggered').runWithBuild()
  expect(output).toContain('Event-triggered functions must not specify a custom path.')
})

test('Functions: internal functions are cleared on the dev timeline', async () => {
  const fixture = await new Fixture(import.meta.url, './fixtures/functions_leftover')
    .withFlags({ debug: false, timeline: 'dev' })
    .withCopyRoot()

  // Before starting Netlify Build, the leftover files should exist and the
  // generated files should not.
  await stat(`${fixture.repositoryRoot}/.netlify/functions-internal/leftover.mjs`)
  await stat(`${fixture.repositoryRoot}/.netlify/edge-functions/leftover.mjs`)
  await expect(stat(`${fixture.repositoryRoot}/.netlify/functions-internal/from-plugin.mjs`)).rejects.toMatchObject({
    code: 'ENOENT',
  })
  await expect(stat(`${fixture.repositoryRoot}/.netlify/edge-functions/from-plugin.mjs`)).rejects.toMatchObject({
    code: 'ENOENT',
  })

  await fixture.runDev(() => {})

  // After running Netlify Build, the leftover files should have been removed
  // but the generated files should have been preserved.
  await expect(stat(`${fixture.repositoryRoot}/.netlify/functions-internal/leftover.mjs`)).rejects.toMatchObject({
    code: 'ENOENT',
  })
  await expect(stat(`${fixture.repositoryRoot}/.netlify/edge-functions/leftover.mjs`)).rejects.toMatchObject({
    code: 'ENOENT',
  })
  await stat(`${fixture.repositoryRoot}/.netlify/functions-internal/from-plugin.mjs`)
  await stat(`${fixture.repositoryRoot}/.netlify/edge-functions/from-plugin.mjs`)
})

test('Functions: cleanup is only triggered when there are internal functions', async () => {
  const fixture = await new Fixture(import.meta.url, './fixtures/internal_functions')
    .withFlags({ debug: false, timeline: 'dev' })
    .withCopyRoot()

  await rm(`${fixture.repositoryRoot}/.netlify/functions-internal/`, { force: true, recursive: true })
  await rm(`${fixture.repositoryRoot}/.netlify/edge-functions/`, { force: true, recursive: true })

  const output = await fixture.runDev(() => {})
  expect(output).not.toContain('Cleaning up leftover files from previous builds')
})

test('Functions: bundles a Netlify Server entry when the feature flag is on', async () => {
  const fixture = await new Fixture(import.meta.url, './fixtures/server_entry')
    .withFlags({ debug: false, featureFlags: { netlify_build_server_entry: true } })
    .withCopyRoot()

  const output = await fixture.runWithBuild()

  expect(output).toContain('Netlify Server detected at netlify/server/index.mjs')

  const functionsDist = await readdir(resolve(fixture.repositoryRoot, '.netlify/functions'))

  expect(functionsDist).toContain('manifest.json')
  expect(functionsDist).toContain('___netlify-server.zip')

  const { functions } = await importJsonFile<FunctionsManifest>(
    resolve(fixture.repositoryRoot, '.netlify/functions/manifest.json'),
  )
  const serverEntry = functions.find(({ name }) => name === '___netlify-server')!

  expect(serverEntry.displayName).toBe('Netlify Server')
  expect(serverEntry.generator).toBe('netlify-server')
  expect(serverEntry.routes).toHaveLength(1)
  expect(serverEntry.routes?.[0].pattern).toBe('/*')
  expect(serverEntry.routes?.[0].prefer_static).toBe(true)
  expect(await pathExists(resolve(fixture.repositoryRoot, '.netlify/server'))).toBe(false)
})

test('Functions: bundles a Netlify Server standalone when netlify_build_server_standalone is on', async () => {
  const fixture = await new Fixture(import.meta.url, './fixtures/server_entry')
    .withFlags({
      debug: false,
      featureFlags: { netlify_build_server_standalone: true },
    })
    .withCopyRoot()

  const output = await fixture.runWithBuild()

  expect(output).toContain('Netlify Server detected at netlify/server/index.mjs')

  // The server no longer travels as a function, so there is no shim to bundle
  // and nothing named after it in the functions output.
  expect(await pathExists(resolve(fixture.repositoryRoot, '.netlify/functions/___netlify-server.zip'))).toBe(false)
  expect(await pathExists(resolve(fixture.repositoryRoot, '.netlify/server-entry'))).toBe(false)

  const serverDist = await readdir(resolve(fixture.repositoryRoot, '.netlify/server'))

  expect(serverDist.sort()).toEqual(['manifest.json', SERVER_ARCHIVE])

  const manifest = await importJsonFile<ServerManifest & FunctionsManifest>(
    resolve(fixture.repositoryRoot, '.netlify/server/manifest.json'),
  )

  // The server's manifest describes the server and nothing else.
  expect(manifest.functions).toBeUndefined()
  expect(manifest.server.path.endsWith(SERVER_ARCHIVE)).toBe(true)
  expect(manifest.server.routes).toHaveLength(1)
  expect(manifest.server.routes?.[0].pattern).toBe('/*')
})

test('Functions: publishes an empty directory for a Netlify Server without a publish directory', async () => {
  const fixture = await new Fixture(import.meta.url, './fixtures/server_default_publish')
    .withFlags({ debug: false, featureFlags: { netlify_build_server_standalone: true } })
    .withCopyRoot()
  const staleFile = resolve(fixture.repositoryRoot, SERVER_PUBLISH_DIR, 'stale.html')

  await mkdir(dirname(staleFile), { recursive: true })
  await writeFile(staleFile, '')

  const output = await fixture.runWithBuild()

  expect(output).toContain('No publish directory is set, so no static files were deployed')
  expect(output).toContain(`PUBLISH_DIR=${SERVER_PUBLISH_DIR}`)
  expect(await readdir(resolve(fixture.repositoryRoot, SERVER_PUBLISH_DIR))).toEqual([])
})

test('Functions: keeps the publish directory a Netlify Server project sets', async () => {
  const fixture = await new Fixture(import.meta.url, './fixtures/server_explicit_publish')
    .withFlags({ debug: false, featureFlags: { netlify_build_server_standalone: true } })
    .withCopyRoot()

  const output = await fixture.runWithBuild()

  expect(output).toContain('PUBLISH_DIR=public')
  expect(await pathExists(resolve(fixture.repositoryRoot, SERVER_PUBLISH_DIR))).toBe(false)
})

test.each([
  ['the project root', 'server_root_publish'],
  ['a parent of the server directory', 'server_parent_publish'],
])('Functions: fails the build when the publish directory set to %s contains a Netlify Server', async (_, name) => {
  const fixture = await new Fixture(import.meta.url, `./fixtures/${name}`)
    .withFlags({ debug: false, featureFlags: { netlify_build_server_standalone: true } })
    .withCopyRoot()

  const { success, output } = await fixture.runWithBuildAndIntrospect()

  expect(success).toBe(false)
  expect(output).toContain('The publish directory contains the Netlify Server source')
  expect(await pathExists(resolve(fixture.repositoryRoot, '.netlify/server'))).toBe(false)
})

test('Functions: writes the in-source config of a Netlify Server to its manifest', async () => {
  const fixture = await new Fixture(import.meta.url, './fixtures/server_with_config')
    .withFlags({
      debug: false,
      featureFlags: { netlify_build_server_standalone: true },
    })
    .withCopyRoot()

  await fixture.runWithBuild()

  const manifest = await importJsonFile<ServerManifest>(
    resolve(fixture.repositoryRoot, '.netlify/server/manifest.json'),
  )

  expect(manifest.server.region).toBe('fra')
  expect(manifest.server.routes).toHaveLength(1)
  expect(manifest.server.routes?.[0].pattern).toBe('/api/*')
  expect(manifest.server.routes?.[0].prefer_static).toBe(true)
})

test('Functions: merges the [server] block of netlify.toml with the in-source config of a Netlify Server', async () => {
  const zipServerSpy = vi.spyOn(serverStep.zipItAndShipIt, 'zipServer')

  const fixture = await new Fixture(import.meta.url, './fixtures/server_with_toml_config')
    .withFlags({
      debug: false,
      featureFlags: { netlify_build_server_standalone: true },
    })
    .withCopyRoot()

  await fixture.runWithBuild()

  const [, , options] = zipServerSpy.mock.calls[0]

  expect(options?.config).toEqual({
    path: '/api/*',
    excludedPath: '/api/internal',
    region: 'cmh',
    scale: { min: 0, max: 5 },
    size: 'large',
    stickySessions: true,
  })

  zipServerSpy.mockRestore()

  const manifest = await importJsonFile<ServerManifest>(
    resolve(fixture.repositoryRoot, '.netlify/server/manifest.json'),
  )

  expect(manifest.server.instanceSize).toBe('medium')
  expect(manifest.server.region).toBe('cmh')
  expect(manifest.server.scale).toEqual({ min: 0, max: 3 })
  expect(manifest.server.stickySessions).toBe(true)
  expect(manifest.server.routes?.map(({ pattern }) => pattern)).toEqual(['/api/*'])
  expect(manifest.server.excludedRoutes?.map(({ pattern }) => pattern)).toEqual(['/api/internal'])
})

test('Functions: bundles a Netlify Server generated by a framework', async () => {
  const fixture = await new Fixture(import.meta.url, './fixtures/framework_server')
    .withFlags({
      debug: false,
      featureFlags: { netlify_build_framework_server: true, netlify_build_server_standalone: true },
    })
    .withCopyRoot()

  const output = await fixture.runWithBuild()

  expect(output).toContain('Netlify Server detected at .netlify/v2/server/index.mjs')

  const manifest = await importJsonFile<ServerManifest>(
    resolve(fixture.repositoryRoot, '.netlify/server/manifest.json'),
  )

  expect(manifest.server.path.endsWith(SERVER_ARCHIVE)).toBe(true)
  expect(manifest.server.routes?.map(({ pattern }) => pattern)).toEqual(['/*'])
})

test('Functions: fails the build when both the project and its framework define a Netlify Server', async () => {
  const fixture = await new Fixture(import.meta.url, './fixtures/framework_server_conflict')
    .withFlags({
      debug: false,
      featureFlags: { netlify_build_framework_server: true, netlify_build_server_standalone: true },
    })
    .withCopyRoot()

  const { success, output } = await fixture.runWithBuildAndIntrospect()

  expect(success).toBe(false)
  expect(output).toContain(
    'Found a Netlify Server in netlify/server/index.mjs and another one generated by your framework in .netlify/v2/server/index.mjs',
  )
  expect(await pathExists(resolve(fixture.repositoryRoot, '.netlify/server'))).toBe(false)
})

test('Functions: does not bundle a server generated by a framework without the framework server flag', async () => {
  const fixture = await new Fixture(import.meta.url, './fixtures/framework_server')
    .withFlags({ debug: false, featureFlags: { netlify_build_server_standalone: true } })
    .withCopyRoot()

  const output = await fixture.runWithBuild()

  expect(output).not.toContain('Netlify Server detected')
  expect(await pathExists(resolve(fixture.repositoryRoot, '.netlify/server'))).toBe(false)
})

test('Functions: bundles the project server and ignores the framework one without the framework server flag', async () => {
  const fixture = await new Fixture(import.meta.url, './fixtures/framework_server_conflict')
    .withFlags({ debug: false, featureFlags: { netlify_build_server_standalone: true } })
    .withCopyRoot()

  const { success, output } = await fixture.runWithBuildAndIntrospect()

  expect(success).toBe(true)
  expect(output).toContain('Netlify Server detected at netlify/server/index.mjs')
  expect(await pathExists(resolve(fixture.repositoryRoot, '.netlify/server/manifest.json'))).toBe(true)
})

test('Functions: merges the [server] block of netlify.toml over the server config a framework sets', async () => {
  const zipServerSpy = vi.spyOn(serverStep.zipItAndShipIt, 'zipServer')

  const fixture = await new Fixture(import.meta.url, './fixtures/framework_server_config')
    .withFlags({
      debug: false,
      featureFlags: { netlify_build_framework_server: true, netlify_build_server_standalone: true },
    })
    .withCopyRoot()

  await fixture.runWithBuild()

  const [, , options] = zipServerSpy.mock.calls[0]

  expect(options?.config).toEqual({
    path: ['/web/*'],
    region: 'cmh',
    scale: { max: 3 },
    size: 'large',
  })

  zipServerSpy.mockRestore()
})

test('Functions: writes the generator set through the Frameworks API to the manifests', async () => {
  const fixture = await new Fixture(import.meta.url, './fixtures/framework_generator_config')
    .withFlags({
      debug: false,
      featureFlags: { netlify_build_framework_server: true, netlify_build_server_standalone: true },
    })
    .withCopyRoot()

  await fixture.runWithBuild()

  const { functions } = await importJsonFile<FunctionsManifest>(
    resolve(fixture.repositoryRoot, '.netlify/functions/manifest.json'),
  )
  const { server } = await importJsonFile<ServerManifest>(
    resolve(fixture.repositoryRoot, '.netlify/server/manifest.json'),
  )

  expect(functions.find(({ name }) => name === 'framework')?.generator).toBe('my-framework@1.0.0')
  expect(server.generator).toBe('my-framework@1.0.0')
})

test('Functions: bundles a standalone Netlify Server alongside the functions, into separate outputs', async () => {
  const fixture = await new Fixture(import.meta.url, './fixtures/server_and_functions')
    .withFlags({ debug: false, featureFlags: { netlify_build_server_standalone: true } })
    .withCopyRoot()

  await fixture.runWithBuild()

  // Two steps writing two manifests, so neither can drop what the other wrote.
  const functionsManifest = await importJsonFile<FunctionsManifest & ServerManifest>(
    resolve(fixture.repositoryRoot, '.netlify/functions/manifest.json'),
  )
  const serverManifest = await importJsonFile<FunctionsManifest & ServerManifest>(
    resolve(fixture.repositoryRoot, '.netlify/server/manifest.json'),
  )

  expect(functionsManifest.functions.map(({ name }) => name)).toEqual(['hello'])
  expect(functionsManifest.server).toBeUndefined()
  expect(serverManifest.functions).toBeUndefined()
  expect(serverManifest.server.path.endsWith(SERVER_ARCHIVE)).toBe(true)
})

test('Functions: builds a Netlify Server only as a standalone server when both channels are on', async () => {
  const fixture = await new Fixture(import.meta.url, './fixtures/server_entry')
    .withFlags({
      debug: false,
      featureFlags: { netlify_build_server_entry: true, netlify_build_server_standalone: true },
    })
    .withCopyRoot()

  const output = await fixture.runWithBuild()

  expect(output.match(/Netlify Server detected/g)).toHaveLength(1)
  expect(await pathExists(resolve(fixture.repositoryRoot, '.netlify/functions/___netlify-server.zip'))).toBe(false)
  expect(await pathExists(resolve(fixture.repositoryRoot, '.netlify/server-entry'))).toBe(false)

  const serverManifest = await importJsonFile<ServerManifest>(
    resolve(fixture.repositoryRoot, '.netlify/server/manifest.json'),
  )

  expect(serverManifest.server.path.endsWith(SERVER_ARCHIVE)).toBe(true)
})

test('Functions: maps build feature flags for the server the way it does for the functions', async () => {
  const zipServerSpy = vi.spyOn(serverStep.zipItAndShipIt, 'zipServer')

  const fixture = await new Fixture(import.meta.url, './fixtures/server_entry')
    .withFlags({
      debug: false,
      featureFlags: { buildbot_zisi_trace_nft: true, netlify_build_server_standalone: true },
    })
    .withCopyRoot()

  await fixture.runWithBuild()

  const [, , options] = zipServerSpy.mock.calls[0]

  expect(options?.featureFlags?.traceWithNft).toBe(true)

  zipServerSpy.mockRestore()
})

test('Functions: ignores a Netlify Server entry when the feature flag is off', async () => {
  const fixture = await new Fixture(import.meta.url, './fixtures/server_entry')
    .withFlags({ debug: false })
    .withCopyRoot()

  const output = await fixture.runWithBuild()

  expect(output).not.toContain('Netlify Server detected')
  expect(await pathExists(resolve(fixture.repositoryRoot, '.netlify/functions/___netlify-server.zip'))).toBe(false)
})

test('Functions: fails the build on multiple Netlify Server entrypoints', async () => {
  const fixture = await new Fixture(import.meta.url, './fixtures/server_entry_multiple')
    .withFlags({ debug: false, featureFlags: { netlify_build_server_entry: true } })
    .withCopyRoot()

  const output = await fixture.runWithBuild()

  expect(output).toContain('Found multiple server entrypoints')
})

test('Functions: passes memory, vcpu and region from netlify.toml to the manifest', async () => {
  const fixture = await new Fixture(import.meta.url, './fixtures/function_resources')
    .withFlags({ debug: false })
    .withCopyRoot()

  await fixture.runWithBuild()

  const { functions } = await importJsonFile<FunctionsManifest>(
    resolve(fixture.repositoryRoot, '.netlify/functions/manifest.json'),
  )
  const getResources = (functionName: string) => {
    const func = functions.find(({ name }) => name === functionName)

    return { memory: func?.memory, region: func?.region, vcpu: func?.vcpu }
  }

  expect(getResources('sized-by-memory')).toEqual({ memory: 2048, region: 'fra', vcpu: undefined })

  // A more specific block's vcpu replaces the wildcard memory
  expect(getResources('sized-by-vcpu')).toEqual({ memory: undefined, region: 'fra', vcpu: 1.5 })

  // In-source configuration takes precedence over netlify.toml
  expect(getResources('sized-in-source')).toEqual({ memory: undefined, region: 'fra', vcpu: 0.5 })
})

test('Functions: loads functions generated with the Frameworks API', async () => {
  const fixture = await new Fixture(import.meta.url, './fixtures/functions_user_and_frameworks')
    .withFlags({ debug: false })
    .withCopyRoot()

  const output = await fixture.runWithBuild()
  const functionsDist = await readdir(resolve(fixture.repositoryRoot, '.netlify/functions'))

  expect(functionsDist).toContain('manifest.json')
  expect(functionsDist).toContain('server.zip')
  expect(functionsDist).toContain('user.zip')

  expect(normalizeOutput(output)).toMatchSnapshot()
})

test('Functions: loads functions from the `.netlify/functions-internal` directory and the Frameworks API', async () => {
  const fixture = await new Fixture(import.meta.url, './fixtures/functions_user_internal_and_frameworks')
    .withFlags({ debug: false })
    .withCopyRoot()

  const output = await fixture.runWithBuild()
  const functionsDist = await readdir(resolve(fixture.repositoryRoot, '.netlify/functions'))

  expect(functionsDist).toContain('manifest.json')
  expect(functionsDist).toContain('server.zip')
  expect(functionsDist).toContain('user.zip')
  expect(functionsDist).toContain('server-internal.zip')

  const { functions } = await importJsonFile<FunctionsManifest>(
    resolve(fixture.repositoryRoot, '.netlify/functions/manifest.json'),
  )

  expect(functions).toHaveLength(5)

  // The Frameworks API takes precedence over the legacy internal directory.
  const frameworksInternalConflict = functions.find(({ name }) => name === 'frameworks-internal-conflict')
  expect(frameworksInternalConflict?.routes?.[0].pattern).toBe('/frameworks-internal-conflict/frameworks')

  // User code takes precedence over the Frameworks API.
  const frameworksUserConflict = functions.find(({ name }) => name === 'frameworks-user-conflict')
  expect(frameworksUserConflict?.routes?.[0].pattern).toBe('/frameworks-user-conflict/user')

  expect(normalizeOutput(output)).toMatchSnapshot()
})

test('Functions: loads functions generated with the Frameworks API in a monorepo setup', async () => {
  const fixture = await new Fixture(import.meta.url, './fixtures/functions_monorepo').withCopyRoot({ git: false })
  const app1 = await fixture
    .withFlags({
      cwd: fixture.repositoryRoot,
      packagePath: 'apps/app-1',
    })
    .runWithBuildAndIntrospect()

  expect(app1.success).toBe(true)

  const app2 = await fixture
    .withFlags({
      cwd: fixture.repositoryRoot,
      packagePath: 'apps/app-2',
    })
    .runWithBuildAndIntrospect()

  expect(app2.success).toBe(true)

  const app1FunctionsDist = await readdir(resolve(fixture.repositoryRoot, 'apps/app-1/.netlify/functions'))
  expect(app1FunctionsDist).toHaveLength(2)
  expect(app1FunctionsDist).toContain('manifest.json')
  expect(app1FunctionsDist).toContain('server.zip')

  const app2FunctionsDist = await readdir(resolve(fixture.repositoryRoot, 'apps/app-2/.netlify/functions'))
  expect(app2FunctionsDist).toHaveLength(3)
  expect(app2FunctionsDist).toContain('manifest.json')
  expect(app2FunctionsDist).toContain('server.zip')
  expect(app2FunctionsDist).toContain('worker.zip')
})

const fakeResult = (overrides: Partial<FunctionResult> = {}): FunctionResult => ({
  name: 'fn',
  runtime: 'js',
  bundler: 'zisi',
  config: {},
  entryFilename: 'fn.js',
  mainFile: 'fn.js',
  path: 'fn.zip',
  ...overrides,
})

test('trackBundleResults: writes the rich summary to the system log', () => {
  const messages: unknown[][] = []
  trackBundleResults({
    systemLog: (...args) => messages.push(args),
    results: [fakeResult({ name: 'a', bundler: 'zisi', bundlerErrors: [{}] })],
  })
  expect(messages).toEqual([
    [
      {
        msg: 'Functions bundling completed successfully',
        bundlers: ['zisi'],
        bundlerCounts: { zisi: 1 },
        fallbackCount: 1,
        warningsCount: 0,
        functions: [
          {
            name: 'a',
            runtime: 'js',
            bundler: 'zisi',
            bundlerReason: null,
            sizeBytes: null,
            hadFallback: true,
            hadWarnings: false,
          },
        ],
      },
    ],
  ])
})

test('trackBundleResults: returns summary stats for metric tags', () => {
  const summary = trackBundleResults({
    systemLog: () => {},
    results: [
      fakeResult({ name: 'a', bundler: 'esbuild' }),
      fakeResult({ name: 'b', bundler: 'zisi', bundlerErrors: [{}] }),
    ],
  })
  expect(summary).toEqual({ bundlers: ['esbuild', 'zisi'], fallbackCount: 1, warningsCount: 0 })
})

test('trackBundleResults: records per-function bundler reason and sizes', () => {
  const messages: unknown[][] = []
  trackBundleResults({
    systemLog: (...args) => messages.push(args),
    results: [
      fakeResult({ name: 'a', bundler: 'nft', bundlerReason: 'flag-forced-nft', size: 100 }),
      fakeResult({ name: 'b', bundler: 'zisi', bundlerReason: 'zisi-default', size: 200 }),
      fakeResult({ name: 'c', bundler: 'nft', bundlerReason: 'esm-default', size: 300 }),
    ],
  })

  expect(messages[0][0]).toMatchObject({
    functions: [
      { name: 'a', bundlerReason: 'flag-forced-nft', sizeBytes: 100 },
      { name: 'b', bundlerReason: 'zisi-default', sizeBytes: 200 },
      { name: 'c', bundlerReason: 'esm-default', sizeBytes: 300 },
    ],
  })
})

// Prebuilt `.zip` JS functions pass through zip-it-and-ship-it with no
// `bundler` field. They should not pollute `bundlers` with `undefined`.
test('trackBundleResults: excludes JS results that have no bundler (prebuilt .zip)', () => {
  const summary = trackBundleResults({
    systemLog: () => {},
    results: [
      fakeResult({ name: 'a', bundler: 'esbuild' }),
      fakeResult({ name: 'b', bundler: undefined }), // prebuilt .zip
    ],
  })
  expect(summary.bundlers).toEqual(['esbuild'])
})

test('Functions: creates metadata file', async () => {
  const fixture = await new Fixture(import.meta.url, './fixtures/v2').withCopyRoot({ git: false })
  const build = await fixture
    .withFlags({
      branch: 'my-branch',
      cwd: fixture.repositoryRoot,
    })
    .runWithBuildAndIntrospect()

  expect(build.success).toBe(true)

  const functionsDistPath = resolve(fixture.repositoryRoot, '.netlify/functions')
  const functionsDistFiles = await readdir(functionsDistPath)

  expect(functionsDistFiles).toContain('manifest.json')
  expect(functionsDistFiles).toContain('test.zip')

  const unzipPath = join(functionsDistPath, `.netlify-test-${String(Date.now())}`)

  await unzipFile(join(functionsDistPath, 'test.zip'), unzipPath)

  const functionFiles = await readdir(unzipPath)

  expect(functionFiles).toContain('___netlify-bootstrap.mjs')
  expect(functionFiles).toContain('___netlify-entry-point.mjs')
  expect(functionFiles).toContain('___netlify-metadata.json')
  expect(functionFiles).toContain('test.mjs')

  const metadata = await importJsonFile<FunctionMetadata>(join(unzipPath, '___netlify-metadata.json'))

  expect(semver.valid(metadata.bootstrap_version)).toBe(metadata.bootstrap_version)
  expect(metadata.branch).toBe('my-branch')
  expect(metadata.version).toBe(1)
})
