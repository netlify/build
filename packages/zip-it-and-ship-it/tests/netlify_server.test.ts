import { mkdir, readdir, readFile, realpath, symlink, writeFile } from 'fs/promises'
import nodeModule from 'module'
import { dirname, join } from 'path'
import { execPath, platform } from 'process'

import { execa } from 'execa'
import { dir as getTmpDir } from 'tmp-promise'
import { describe, expect, test } from 'vitest'

import { findServerEntry, getServerRoutes, zipFunctions, zipServer, type NetlifyServerConfig } from '../src/main.js'
import type { FunctionBundlingUserError } from '../src/utils/error.js'
import type { Manifest, ServerManifest } from '../src/manifest.js'

import { FIXTURES_DIR } from './helpers/main.js'

const FIXTURE = join(FIXTURES_DIR, 'netlify-server')
const FUNCTIONS_DIR = join(FIXTURE, 'functions')
const SERVER_ENTRY = join(FIXTURE, 'netlify', 'server', 'index.js')
const SERVER_ARCHIVE = 'server.tgz'

const readManifest = async (path: string): Promise<Manifest> => JSON.parse(await readFile(path, 'utf-8')) as Manifest

// The two halves are built the way the two build steps build them: one call
// each, into a destination of its own.
const bundleFixture = async (server?: { path: string }) => {
  const { path: tmpDir } = await getTmpDir({ prefix: 'zip-it-test', unsafeCleanup: true })
  const functionsDest = join(tmpDir, 'functions')
  const serverDest = join(tmpDir, 'server')

  const functionsResult = await zipFunctions({ user: { directories: [FUNCTIONS_DIR] } }, functionsDest, {
    basePath: FIXTURE,
  })
  const serverResult =
    server === undefined ? undefined : await zipServer(server.path, serverDest, { basePath: FIXTURE })

  return {
    functionsManifest: await readManifest(join(functionsDest, 'manifest.json')),
    functionsResult,
    serverDest,
    serverManifest:
      server === undefined ? undefined : ((await readManifest(join(serverDest, 'manifest.json'))) as ServerManifest),
    serverResult,
    tmpDir,
  }
}

describe('Netlify Server', () => {
  test('Reports the server on its own and never among the functions', async () => {
    const { functionsManifest, functionsResult, serverManifest, serverResult } = await bundleFixture({
      path: SERVER_ENTRY,
    })

    expect(serverManifest?.server.path.endsWith(SERVER_ARCHIVE)).toBe(true)
    expect(functionsManifest.functions.map(({ name }) => name)).toEqual(['hello'])
    expect(serverResult?.path.endsWith(SERVER_ARCHIVE)).toBe(true)
    expect(functionsResult.map(({ name }) => name)).toEqual(['hello'])
    expect(functionsManifest.server).toBeUndefined()
  })

  test('Bundles the server from the user entry file, with no generated file in between', async () => {
    const { serverManifest } = await bundleFixture({ path: SERVER_ENTRY })

    expect(serverManifest?.server.mainFile).toBe(SERVER_ENTRY)
  })

  test('Gives the server a catch-all route that prefers static files', async () => {
    const { serverManifest } = await bundleFixture({ path: SERVER_ENTRY })

    expect(serverManifest?.server.routes).toHaveLength(1)
    expect(serverManifest?.server.routes?.[0]?.pattern).toBe('/*')
    expect(serverManifest?.server.routes?.[0]?.prefer_static).toBe(true)
  })

  test('Writes the server and the functions into the destinations they are given', async () => {
    const { path: tmpDir } = await getTmpDir({ prefix: 'zip-it-test', unsafeCleanup: true })
    const functionsDest = join(tmpDir, 'functions')
    const serverDest = join(tmpDir, 'server')

    const functionsResult = await zipFunctions({ user: { directories: [FUNCTIONS_DIR] } }, functionsDest, {
      basePath: FIXTURE,
    })
    const serverResult = await zipServer(SERVER_ENTRY, serverDest, { basePath: FIXTURE })

    expect(serverResult.path).toBe(join(serverDest, SERVER_ARCHIVE))
    expect(functionsResult.every(({ path }) => path.startsWith(functionsDest))).toBe(true)
  })

  test('Describes each destination in its own manifest', async () => {
    const { path: tmpDir } = await getTmpDir({ prefix: 'zip-it-test', unsafeCleanup: true })
    const functionsDest = join(tmpDir, 'functions')
    const serverDest = join(tmpDir, 'server')

    await zipFunctions({ user: { directories: [FUNCTIONS_DIR] } }, functionsDest, { basePath: FIXTURE })
    await zipServer(SERVER_ENTRY, serverDest, { basePath: FIXTURE })

    // Neither call can drop what the other wrote, which is what lets them be
    // separate build steps.
    const functionsManifest = await readManifest(join(functionsDest, 'manifest.json'))
    const serverManifest = await readManifest(join(serverDest, 'manifest.json'))

    expect(functionsManifest.functions.map(({ name }) => name)).toEqual(['hello'])
    expect((functionsManifest as ServerManifest).server).toBeUndefined()

    // No `functions: []` here: an empty list would read as "this deploy has no
    // functions" rather than "this manifest does not describe them".
    expect(serverManifest.functions).toBeUndefined()
    expect((serverManifest as ServerManifest).server.path).toBe(join(serverDest, SERVER_ARCHIVE))
  })

  test('Bundles the server ready to run on Play, not as a Lambda function', async () => {
    const { serverResult } = await bundleFixture({ path: SERVER_ENTRY })
    const archive = serverResult!.path

    expect(archive.endsWith('.tgz')).toBe(true)

    const extractDir = join(archive, '..', 'extracted')

    await mkdir(extractDir, { recursive: true })
    await execa('tar', ['-xzf', archive, '-C', extractDir])

    const contents = (await readdir(extractDir)).sort()

    // Nothing rewrites this bundle after the build, so it carries the marker the
    // guest reads and the entry file the guest imports, and no Lambda bootstrap.
    expect(contents).toContain('___netlify-server.json')
    expect(contents).not.toContain('___netlify-bootstrap.mjs')
    expect(await readFile(join(extractDir, '___netlify-server.json'), 'utf-8')).toBe('{}')
    expect(await readFile(join(extractDir, '___netlify-entry-point.mjs'), 'utf-8')).toMatch(
      /export \* as func from '\.\//,
    )
  })

  test('Builds for Play even when the functions are not archived', async () => {
    const { path: tmpDir } = await getTmpDir({ prefix: 'zip-it-test', unsafeCleanup: true })

    await zipFunctions({ user: { directories: [FUNCTIONS_DIR] } }, join(tmpDir, 'functions'), {
      archiveFormat: 'none',
      basePath: FIXTURE,
    })

    const result = await zipServer(SERVER_ENTRY, join(tmpDir, 'server'), { basePath: FIXTURE })

    expect(result.path.endsWith('.tgz')).toBe(true)
  })

  test('Takes no function configuration at all', async () => {
    const { path: tmpDir } = await getTmpDir({ prefix: 'zip-it-test', unsafeCleanup: true })

    // The server is built by a call of its own, which has nowhere to put
    // function configuration: no `[functions.server]` block, no `[functions."*"]`
    // defaults, and no unscoped lookup by the entry file's name.
    const result = await zipServer(SERVER_ENTRY, tmpDir, { basePath: FIXTURE })

    expect(result).not.toHaveProperty('memory')
    expect(result).not.toHaveProperty('vcpu')
    expect(result.region).toBeUndefined()
    expect(result.instanceSize).toBeUndefined()
  })

  test('Omits the properties that only make sense for a function', async () => {
    const { serverManifest } = await bundleFixture({ path: SERVER_ENTRY })

    expect(serverManifest?.server).not.toHaveProperty('schedule')
    expect(serverManifest?.server).not.toHaveProperty('timeout')
    expect(serverManifest?.server).not.toHaveProperty('priority')
    expect(serverManifest?.server).not.toHaveProperty('invocationMode')
    expect(serverManifest?.server).not.toHaveProperty('generator')
    expect(serverManifest?.server).not.toHaveProperty('memory')
    expect(serverManifest?.server).not.toHaveProperty('vcpu')
  })

  test('Bundles a deploy that has a server and no functions', async () => {
    const { path: tmpDir } = await getTmpDir({ prefix: 'zip-it-test', unsafeCleanup: true })
    const manifestPath = join(tmpDir, 'manifest.json')
    const result = await zipServer(SERVER_ENTRY, tmpDir, { basePath: FIXTURE, manifest: manifestPath })

    expect(result.path.endsWith(SERVER_ARCHIVE)).toBe(true)
    expect((await readManifest(manifestPath)).functions).toBeUndefined()
  })

  test('Leaves the manifest untouched when no server is given', async () => {
    const { functionsManifest, serverManifest } = await bundleFixture()

    expect(serverManifest).toBeUndefined()
    expect((functionsManifest as ServerManifest).server).toBeUndefined()
    expect(functionsManifest.functions.map(({ name }) => name)).toEqual(['hello'])
  })

  test('Traces a CommonJS server with NFT rather than the legacy bundler', async () => {
    const fixture = join(FIXTURES_DIR, 'netlify-server-cjs')
    const { path: tmpDir } = await getTmpDir({ prefix: 'zip-it-test', unsafeCleanup: true })

    const result = await zipServer(join(fixture, 'netlify', 'server', 'index.js'), tmpDir, { basePath: fixture })

    // Left to the function heuristics this would be `zisi`, since the entry is
    // CommonJS and so reads as a v1 function.
    expect(result.bundler).toBe('nft')
    expect(result.runtimeVersion).toBeDefined()
  })

  describe('Whichever shape the server is written in', () => {
    // A framework server exports nothing, so the static analysis that tells a
    // v1 function from a v2 one reads it as v1. Nothing about the bundle may
    // follow from that.
    const SHAPES = {
      'framework mode': join(FIXTURES_DIR, 'netlify-server-framework'),
      'Netlify syntax': FIXTURE,
    }

    const bundleShape = async (fixture: string) => {
      const { path: tmpDir } = await getTmpDir({ prefix: 'zip-it-test', unsafeCleanup: true })
      const result = await zipServer(join(fixture, 'netlify', 'server', 'index.js'), tmpDir, { basePath: fixture })
      const extractDir = join(tmpDir, 'extracted')

      await mkdir(extractDir, { recursive: true })
      await execa('tar', ['-xzf', result.path, '-C', extractDir])

      return { contents: (await readdir(extractDir)).sort(), result }
    }

    test.each(Object.entries(SHAPES))('Carries the entry file the guest imports (%s)', async (_name, fixture) => {
      const { contents } = await bundleShape(fixture)

      // The guest imports a fixed path, so the bundle is only runnable if the
      // entry file is in it.
      expect(contents).toContain('___netlify-entry-point.mjs')
      expect(contents).toContain('___netlify-server.json')
    })

    test('Is bundled and versioned the same either way', async () => {
      const [framework, netlify] = await Promise.all(Object.values(SHAPES).map(bundleShape))

      expect(framework.result.bundler).toBe(netlify.result.bundler)
      expect(framework.result.runtimeVersion).toBe(netlify.result.runtimeVersion)
      expect(framework.result.runtimeVersion).toBeDefined()
    })
  })

  test('Fails the build when the server entry cannot be read, as a user error', async () => {
    const { path: tmpDir } = await getTmpDir({ prefix: 'zip-it-test', unsafeCleanup: true })

    const error = await zipServer(join(FIXTURE, 'netlify', 'server', 'nope.js'), tmpDir, {
      basePath: FIXTURE,
    }).catch((err: unknown) => err)

    expect(error).toBeInstanceOf(Error)
    expect((error as Error).message).toContain('Could not read the Netlify Server')

    // Carries the tag that makes the build report it as the user's file being
    // wrong rather than an internal failure.
    expect((error as FunctionBundlingUserError).customErrorInfo).toEqual({
      type: 'functionsBundling',
      location: { functionName: 'server', runtime: 'js' },
    })
  })

  test('zipFunctions bundles only functions and still returns an array', async () => {
    const { path: tmpDir } = await getTmpDir({ prefix: 'zip-it-test', unsafeCleanup: true })
    const manifestPath = join(tmpDir, 'manifest.json')
    const results = await zipFunctions({ user: { directories: [FUNCTIONS_DIR] } }, tmpDir, {
      basePath: FIXTURE,
      manifest: manifestPath,
    })

    expect(Array.isArray(results)).toBe(true)
    expect(results.map(({ name }) => name)).toEqual(['hello'])
    expect(((await readManifest(manifestPath)) as ServerManifest).server).toBeUndefined()
  })
})

describe('Netlify Server in-source configuration', () => {
  const FRAMEWORK_SERVER = `import { createServer } from 'node:http'

createServer((_req, res) => res.end('hello')).listen(process.env.PORT)
`

  const bundleSource = async (
    filename: string,
    source: string,
    extraFiles: Record<string, string> = {},
    config?: NetlifyServerConfig,
  ) => {
    const { path: tmpDir } = await getTmpDir({ prefix: 'zip-it-test', unsafeCleanup: true })
    const serverDir = join(tmpDir, 'netlify', 'server')
    const destDir = join(tmpDir, 'out')

    await mkdir(serverDir, { recursive: true })
    await writeFile(join(serverDir, filename), source)

    // In-source `includedFiles` are relative to the entry file, so extra files
    // live next to it.
    for (const [name, contents] of Object.entries(extraFiles)) {
      await mkdir(dirname(join(serverDir, name)), { recursive: true })
      await writeFile(join(serverDir, name), contents)
    }

    const result = await zipServer(join(serverDir, filename), destDir, { basePath: tmpDir, config })
    const manifest = (await readManifest(join(destDir, 'manifest.json'))) as ServerManifest

    return { destDir, manifest, result }
  }

  test('Reads the config of a framework server that exports nothing else', async () => {
    const { manifest } = await bundleSource(
      'index.mjs',
      `${FRAMEWORK_SERVER}
export const config = { region: 'fra' }
`,
    )

    expect(manifest.server.region).toBe('fra')
  })

  test('Reads the config of a CommonJS framework server', async () => {
    const { manifest } = await bundleSource(
      'index.js',
      `const { createServer } = require('node:http')

module.exports = createServer((_req, res) => res.end('hello'))
module.exports.config = { region: 'fra' }
`,
    )

    expect(manifest.server.region).toBe('fra')
  })

  test('Bundles the files a framework server includes in its config', async () => {
    const { destDir, result } = await bundleSource(
      'index.mjs',
      `${FRAMEWORK_SERVER}
export const config = { includedFiles: ['data/**'] }
`,
      { 'data/seed.json': '{}' },
    )

    const extractDir = join(destDir, 'extracted')

    await mkdir(extractDir, { recursive: true })
    await execa('tar', ['-xzf', result.path, '-C', extractDir])

    expect(await readFile(join(extractDir, 'data', 'seed.json'), 'utf-8')).toBe('{}')
  })

  test('Reads the config of a server using the Netlify syntax', async () => {
    const { manifest } = await bundleSource(
      'index.mjs',
      `export default async () => new Response('hello')

export const config = { region: 'fra' }
`,
    )

    expect(manifest.server.region).toBe('fra')
  })

  test.each([
    ['as const', `export const config = { path: '/api/*', region: 'fra' } as const`],
    [
      'satisfies',
      `import type { Config } from '@netlify/server'\n\nexport const config = { path: '/api/*', region: 'fra' } satisfies Config`,
    ],
  ])('Reads a config written with %s', async (_name, configSource) => {
    const { manifest } = await bundleSource('index.ts', `${FRAMEWORK_SERVER}\n${configSource}\n`)

    expect(manifest.server.region).toBe('fra')
    expect(manifest.server.routes?.map(({ pattern }) => pattern)).toEqual(['/api/*'])
  })

  test('Reads the config property of a default export object', async () => {
    const { manifest } = await bundleSource(
      'index.mjs',
      `export default {
  fetch: () => new Response('hello'),
  config: { region: 'fra' },
}
`,
    )

    expect(manifest.server.region).toBe('fra')
  })

  test('Fails the build on a property servers do not support, as a user error', async () => {
    const error = await bundleSource(
      'index.mjs',
      `${FRAMEWORK_SERVER}
export const config = { schedule: '@daily', region: 'fra' }
`,
    ).catch((err: unknown) => err)

    expect((error as Error).message).toBe("Netlify Server does not support the 'schedule' configuration property")
    expect((error as FunctionBundlingUserError).customErrorInfo).toEqual({
      type: 'functionsBundling',
      location: { functionName: 'server', runtime: 'js' },
    })
  })

  test('Narrows the paths a framework server claims', async () => {
    const { manifest } = await bundleSource(
      'index.mjs',
      `${FRAMEWORK_SERVER}
export const config = { path: '/api/*' }
`,
    )

    expect(manifest.server.routes).toEqual([
      { pattern: '/api/*', expression: '^\\/api(?:\\/(.*))\\/?$', prefer_static: true },
    ])
  })

  test('Claims every path in a list', async () => {
    const { manifest } = await bundleSource(
      'index.mjs',
      `export default async () => new Response('hello')

export const config = { path: ['/api/*', '/auth/login'] }
`,
    )

    expect(manifest.server.routes?.map(({ pattern }) => pattern)).toEqual(['/api/*', '/auth/login'])
    expect(manifest.server.routes?.every(({ prefer_static: preferStatic }) => preferStatic)).toBe(true)
  })

  test('Leaves out the paths the config excludes', async () => {
    const { manifest } = await bundleSource(
      'index.mjs',
      `${FRAMEWORK_SERVER}
export const config = { path: '/api/*', excludedPath: ['/api/internal', '/api/admin/*'] }
`,
    )

    expect(manifest.server.routes?.map(({ pattern }) => pattern)).toEqual(['/api/*'])
    expect(manifest.server.excludedRoutes?.map(({ pattern }) => pattern)).toEqual(['/api/internal', '/api/admin/*'])
  })

  test('Excludes nothing when the config names no excluded paths', async () => {
    const { manifest } = await bundleSource('index.mjs', FRAMEWORK_SERVER)

    expect(manifest.server.excludedRoutes).toBeUndefined()
  })

  test('Claims every path when the config names none', async () => {
    const { manifest } = await bundleSource(
      'index.mjs',
      `${FRAMEWORK_SERVER}
export const config = { region: 'fra' }
`,
    )

    expect(manifest.server.routes?.map(({ pattern }) => pattern)).toEqual(['/*'])
  })

  test('Reads the routes a server claims without bundling it', async () => {
    const { path: tmpDir } = await getTmpDir({ prefix: 'zip-it-test', unsafeCleanup: true })
    const narrowed = join(tmpDir, 'narrowed.mjs')
    const unconfigured = join(tmpDir, 'unconfigured.mjs')

    await writeFile(narrowed, `${FRAMEWORK_SERVER}\nexport const config = { path: '/api/*' }\n`)
    await writeFile(unconfigured, FRAMEWORK_SERVER)

    const { manifest } = await bundleSource('index.mjs', await readFile(narrowed, 'utf-8'))

    expect(await getServerRoutes(narrowed)).toEqual(manifest.server.routes)
    expect((await getServerRoutes(unconfigured)).map(({ pattern }) => pattern)).toEqual(['/*'])
  })

  test.each([['path'], ['excludedPath']])(
    'Fails the build on a %s that does not start with a slash',
    async (property) => {
      const error = await bundleSource(
        'index.mjs',
        `${FRAMEWORK_SERVER}
export const config = { ${property}: 'api/*' }
`,
      ).catch((err: unknown) => err)

      expect((error as Error).message).toBe(
        `Netlify Server has a configuration error on '${property}': Must start with a '/'`,
      )
    },
  )

  test('Accepts the server regions in any casing', async () => {
    const { manifest } = await bundleSource(
      'index.mjs',
      `${FRAMEWORK_SERVER}
export const config = { region: 'CMH' }
`,
    )

    expect(manifest.server.region).toBe('cmh')
  })

  test.each(['sfo', 'iad'])('Fails the build on %s, a region servers do not run in', async (region) => {
    const error = await bundleSource(
      'index.mjs',
      `${FRAMEWORK_SERVER}
export const config = { region: '${region}' }
`,
    ).catch((err: unknown) => err)

    expect((error as Error).message).toMatch(/^Netlify Server has a configuration error on 'region': /)
  })

  test.each(['small', 'medium', 'large'])('Writes the %s size to the manifest as the instance size', async (size) => {
    const { manifest, result } = await bundleSource(
      'index.mjs',
      `${FRAMEWORK_SERVER}
export const config = { size: '${size}' }
`,
    )

    expect(manifest.server.instanceSize).toBe(size)
    expect(result.instanceSize).toBe(size)
    expect(result.size).not.toBe(size)
  })

  test('Writes the generator to the manifest', async () => {
    const { manifest, result } = await bundleSource(
      'index.mjs',
      `${FRAMEWORK_SERVER}
export const config = { generator: '@astrojs/netlify@7.0.0' }
`,
    )

    expect(manifest.server.generator).toBe('@astrojs/netlify@7.0.0')
    expect(result.generator).toBe('@astrojs/netlify@7.0.0')
  })

  test('Leaves the generator to the deploy backend when the config sets none', async () => {
    const { manifest, result } = await bundleSource('index.mjs', FRAMEWORK_SERVER)

    expect(manifest.server.generator).toBeUndefined()
    expect(result.generator).toBeUndefined()
  })

  test('Accepts the server sizes in any casing', async () => {
    const { manifest } = await bundleSource(
      'index.mjs',
      `${FRAMEWORK_SERVER}
export const config = { size: 'Medium' }
`,
    )

    expect(manifest.server.instanceSize).toBe('medium')
  })

  test('Leaves the instance size to the deploy backend when the config sets none', async () => {
    const { manifest } = await bundleSource(
      'index.mjs',
      `${FRAMEWORK_SERVER}
export const config = { region: 'fra' }
`,
    )

    expect(manifest.server).not.toHaveProperty('instanceSize')
  })

  test('Fails the build on a size servers do not run on', async () => {
    const error = await bundleSource(
      'index.mjs',
      `${FRAMEWORK_SERVER}
export const config = { size: 'xlarge' }
`,
    ).catch((err: unknown) => err)

    expect((error as Error).message).toMatch(/^Netlify Server has a configuration error on 'size': /)
    expect((error as FunctionBundlingUserError).customErrorInfo).toEqual({
      type: 'functionsBundling',
      location: { functionName: 'server', runtime: 'js' },
    })
  })

  test.each(['externalNodeModules', 'ignoredNodeModules'])(
    'Fails the build on %s, which only applies to esbuild',
    async (property) => {
      const error = await bundleSource(
        'index.mjs',
        `${FRAMEWORK_SERVER}
export const config = { ${property}: ['pg'] }
`,
      ).catch((err: unknown) => err)

      expect((error as Error).message).toBe(`Netlify Server does not support the '${property}' configuration property`)
    },
  )

  test('Fails the build on an invalid includedFiles', async () => {
    const error = await bundleSource(
      'index.mjs',
      `${FRAMEWORK_SERVER}
export const config = { includedFiles: 'data/**' }
`,
    ).catch((err: unknown) => err)

    expect((error as Error).message).toMatch(/^Netlify Server has a configuration error on 'includedFiles': /)
  })

  test('Writes the scale bounds to the manifest', async () => {
    const { manifest, result } = await bundleSource(
      'index.mjs',
      `${FRAMEWORK_SERVER}
export const config = { scale: { min: 0, max: 3 } }
`,
    )

    expect(manifest.server.scale).toEqual({ min: 0, max: 3 })
    expect(result.scale).toEqual({ min: 0, max: 3 })
  })

  test('Writes only the scale bound the config sets', async () => {
    const { manifest } = await bundleSource(
      'index.mjs',
      `${FRAMEWORK_SERVER}
export const config = { scale: { max: 5 } }
`,
    )

    expect(manifest.server.scale).toEqual({ max: 5 })
  })

  test.each([
    ['the config sets no scale', '{ size: "small" }'],
    ['the scale sets no bounds', '{ scale: {} }'],
  ])('Leaves the scale to the deploy backend when %s', async (_, config) => {
    const { manifest, result } = await bundleSource(
      'index.mjs',
      `${FRAMEWORK_SERVER}
export const config = ${config}
`,
    )

    expect(manifest.server).not.toHaveProperty('scale')
    expect(result).not.toHaveProperty('scale')
  })

  test.each([
    ['scale.min', '{ min: 1.5 }', 'Must be an integer greater than or equal to 0'],
    ['scale.min', '{ min: "1" }', 'Must be an integer greater than or equal to 0'],
    ['scale.max', '{ max: 0 }', 'Must be an integer greater than or equal to 1'],
    ['scale.max', '{ max: 2.5 }', 'Must be an integer greater than or equal to 1'],
    ['scale', '{ min: 4, max: 2 }', "'min' cannot be greater than 'max'"],
    ['scale', '3', 'Invalid input: expected object, received number'],
  ])('Fails the build on an invalid %s, as a user error', async (property, scale, message) => {
    const error = await bundleSource(
      'index.mjs',
      `${FRAMEWORK_SERVER}
export const config = { scale: ${scale} }
`,
    ).catch((err: unknown) => err)

    expect((error as Error).message).toBe(`Netlify Server has a configuration error on '${property}': ${message}`)
    expect((error as FunctionBundlingUserError).customErrorInfo).toEqual({
      type: 'functionsBundling',
      location: { functionName: 'server', runtime: 'js' },
    })
  })

  test('Writes sticky sessions to the manifest', async () => {
    const { manifest, result } = await bundleSource(
      'index.mjs',
      `${FRAMEWORK_SERVER}
export const config = { stickySessions: true }
`,
    )

    expect(manifest.server.stickySessions).toBe(true)
    expect(result.stickySessions).toBe(true)
  })

  test('Leaves sticky sessions to the deploy backend when the config sets none', async () => {
    const { manifest, result } = await bundleSource(
      'index.mjs',
      `${FRAMEWORK_SERVER}
export const config = { size: "small" }
`,
    )

    expect(manifest.server).not.toHaveProperty('stickySessions')
    expect(result).not.toHaveProperty('stickySessions')
  })

  test('Fails the build on a stickySessions that is not a boolean, as a user error', async () => {
    const error = await bundleSource(
      'index.mjs',
      `${FRAMEWORK_SERVER}
export const config = { stickySessions: 'yes' }
`,
    ).catch((err: unknown) => err)

    expect((error as Error).message).toBe(
      "Netlify Server has a configuration error on 'stickySessions': Invalid input: expected boolean, received string",
    )
    expect((error as FunctionBundlingUserError).customErrorInfo).toEqual({
      type: 'functionsBundling',
      location: { functionName: 'server', runtime: 'js' },
    })
  })

  test('Fails the build on a scale property servers do not support', async () => {
    const error = await bundleSource(
      'index.mjs',
      `${FRAMEWORK_SERVER}
export const config = { scale: { max: 3, target: 2 } }
`,
    ).catch((err: unknown) => err)

    expect((error as Error).message).toBe("Netlify Server does not support the 'scale.target' configuration property")
  })

  test.each([
    ['memory', '2048'],
    ['vcpu', '1'],
  ])('Fails the build on %s, which servers do not take', async (property, value) => {
    const error = await bundleSource(
      'index.mjs',
      `${FRAMEWORK_SERVER}
export const config = { ${property}: ${value} }
`,
    ).catch((err: unknown) => err)

    expect((error as Error).message).toBe(`Netlify Server does not support the '${property}' configuration property`)
  })
})

describe('findServerEntry', () => {
  const inTmpDir = async (files: string[]) => {
    const { path: tmpDir } = await getTmpDir({ prefix: 'zip-it-test', unsafeCleanup: true })
    const serverDir = join(tmpDir, 'netlify', 'server')

    await mkdir(serverDir, { recursive: true })
    await Promise.all(files.map((name) => writeFile(join(serverDir, name), '')))

    return serverDir
  }

  test('Finds the entrypoint, ignoring files that are not one', async () => {
    const serverDir = await inTmpDir(['index.mjs', 'helper.mjs', 'README.md'])

    expect(await findServerEntry(serverDir)).toBe(join(serverDir, 'index.mjs'))
  })

  test.each(['index.js', 'index.mjs', 'index.ts', 'index.mts'])('Accepts %s', async (name) => {
    const serverDir = await inTmpDir([name])

    expect(await findServerEntry(serverDir)).toBe(join(serverDir, name))
  })

  test('Returns undefined when the directory does not exist', async () => {
    const { path: tmpDir } = await getTmpDir({ prefix: 'zip-it-test', unsafeCleanup: true })

    expect(await findServerEntry(join(tmpDir, 'nope'))).toBeUndefined()
  })

  test('Returns undefined when the directory holds no entrypoint', async () => {
    const serverDir = await inTmpDir(['helper.mjs'])

    expect(await findServerEntry(serverDir)).toBeUndefined()
  })

  test('Returns undefined when the path is not a directory', async () => {
    const { path: tmpDir } = await getTmpDir({ prefix: 'zip-it-test', unsafeCleanup: true })
    const filePath = join(tmpDir, 'server')

    await writeFile(filePath, '')

    expect(await findServerEntry(filePath)).toBeUndefined()
  })

  test('Throws on more than one entrypoint', async () => {
    const serverDir = await inTmpDir(['index.js', 'index.ts'])

    await expect(findServerEntry(serverDir)).rejects.toThrow(
      `Found multiple server entrypoints in ${serverDir} (index.js, index.ts). A site can have one server only.`,
    )
  })
})

describe('Netlify Server configuration from the Netlify configuration file', () => {
  const FRAMEWORK_SERVER = `import { createServer } from 'node:http'

createServer((_req, res) => res.end('hello')).listen(process.env.PORT)
`

  const writeServer = async (source: string) => {
    const { path: tmpDir } = await getTmpDir({ prefix: 'zip-it-test', unsafeCleanup: true })
    const serverDir = join(tmpDir, 'netlify', 'server')

    await mkdir(serverDir, { recursive: true })
    await writeFile(join(serverDir, 'index.mjs'), source)

    return { entryPath: join(serverDir, 'index.mjs'), tmpDir }
  }

  const bundleWithConfig = async (source: string, config: NetlifyServerConfig) => {
    const { entryPath, tmpDir } = await writeServer(source)
    const destDir = join(tmpDir, 'out')
    const result = await zipServer(entryPath, destDir, { basePath: tmpDir, config })
    const manifest = (await readManifest(join(destDir, 'manifest.json'))) as ServerManifest

    return { entryPath, manifest, result }
  }

  test('Applies the configuration to a server that has none of its own', async () => {
    const { manifest } = await bundleWithConfig(FRAMEWORK_SERVER, {
      path: ['/api/*', '/auth/login'],
      excludedPath: '/api/internal',
      region: 'FRA',
      size: 'large',
    })

    expect(manifest.server.instanceSize).toBe('large')
    expect(manifest.server.region).toBe('fra')
    expect(manifest.server.routes?.map(({ pattern }) => pattern)).toEqual(['/api/*', '/auth/login'])
    expect(manifest.server.routes?.every(({ prefer_static: preferStatic }) => preferStatic)).toBe(true)
    expect(manifest.server.excludedRoutes?.map(({ pattern }) => pattern)).toEqual(['/api/internal'])
  })

  test('Applies the generator from the configuration', async () => {
    const { manifest, result } = await bundleWithConfig(FRAMEWORK_SERVER, { generator: 'my-framework@1.0.0' })

    expect(manifest.server.generator).toBe('my-framework@1.0.0')
    expect(result.generator).toBe('my-framework@1.0.0')
  })

  test('Prefers the generator in the entry file to the one from the configuration', async () => {
    const { manifest } = await bundleWithConfig(
      `${FRAMEWORK_SERVER}
export const config = { generator: 'in-source@2.0.0' }
`,
      { generator: 'from-config@1.0.0' },
    )

    expect(manifest.server.generator).toBe('in-source@2.0.0')
  })

  test('Applies the scale from the configuration', async () => {
    const { manifest } = await bundleWithConfig(FRAMEWORK_SERVER, { scale: { min: 0, max: 3 } })

    expect(manifest.server.scale).toEqual({ min: 0, max: 3 })
  })

  test('Takes a single path', async () => {
    const { manifest } = await bundleWithConfig(FRAMEWORK_SERVER, { path: '/api/*' })

    expect(manifest.server.routes?.map(({ pattern }) => pattern)).toEqual(['/api/*'])
  })

  test('Lets the in-source configuration win property by property', async () => {
    const { manifest } = await bundleWithConfig(
      `${FRAMEWORK_SERVER}
export const config = { size: 'small' }
`,
      { path: '/api/*', region: 'cmh', size: 'large' },
    )

    expect(manifest.server.instanceSize).toBe('small')
    expect(manifest.server.region).toBe('cmh')
    expect(manifest.server.routes?.map(({ pattern }) => pattern)).toEqual(['/api/*'])
  })

  test('Applies sticky sessions from the configuration', async () => {
    const { manifest } = await bundleWithConfig(FRAMEWORK_SERVER, { stickySessions: true })

    expect(manifest.server.stickySessions).toBe(true)
  })

  test('Lets the in-source configuration turn off sticky sessions', async () => {
    const { manifest } = await bundleWithConfig(
      `${FRAMEWORK_SERVER}
export const config = { stickySessions: false }
`,
      { stickySessions: true },
    )

    expect(manifest.server.stickySessions).toBe(false)
  })

  test('Lets the in-source configuration win scale bound by scale bound', async () => {
    const { manifest } = await bundleWithConfig(
      `${FRAMEWORK_SERVER}
export const config = { scale: { max: 3 } }
`,
      { scale: { min: 1, max: 10 } },
    )

    expect(manifest.server.scale).toEqual({ min: 1, max: 3 })
  })

  test('Combines a scale bound from each source', async () => {
    const { manifest } = await bundleWithConfig(
      `${FRAMEWORK_SERVER}
export const config = { scale: { max: 3 } }
`,
      { scale: { min: 0 } },
    )

    expect(manifest.server.scale).toEqual({ min: 0, max: 3 })
  })

  test('Fails the build when the combined scale bounds are out of order, as a user error', async () => {
    const error = await bundleWithConfig(
      `${FRAMEWORK_SERVER}
export const config = { scale: { max: 2 } }
`,
      { scale: { min: 4 } },
    ).catch((err: unknown) => err)

    expect((error as Error).message).toBe(
      "Netlify Server has a configuration error on 'scale': 'min' (4) cannot be greater than 'max' (2) once the in-source configuration and the [server] block are combined",
    )
    expect((error as FunctionBundlingUserError).customErrorInfo).toEqual({
      type: 'functionsBundling',
      location: { functionName: 'server', runtime: 'js' },
    })
  })

  test('Lets an in-source path replace the configured paths', async () => {
    const { manifest } = await bundleWithConfig(
      `${FRAMEWORK_SERVER}
export const config = { path: '/app/*', region: 'fra' }
`,
      { path: ['/api/*', '/auth/login'], region: 'cmh' },
    )

    expect(manifest.server.region).toBe('fra')
    expect(manifest.server.routes?.map(({ pattern }) => pattern)).toEqual(['/app/*'])
  })

  test('Lets in-source excluded paths replace the configured ones', async () => {
    const { manifest } = await bundleWithConfig(
      `${FRAMEWORK_SERVER}
export const config = { excludedPath: '/app/private' }
`,
      { excludedPath: ['/api/internal', '/api/admin/*'] },
    )

    expect(manifest.server.excludedRoutes?.map(({ pattern }) => pattern)).toEqual(['/app/private'])
  })

  test('Reads the routes a server claims from the configuration without bundling it', async () => {
    const { entryPath } = await writeServer(FRAMEWORK_SERVER)
    const { entryPath: configuredEntryPath } = await writeServer(
      `${FRAMEWORK_SERVER}\nexport const config = { path: '/app/*' }\n`,
    )

    expect((await getServerRoutes(entryPath, { config: { path: '/api/*' } })).map(({ pattern }) => pattern)).toEqual([
      '/api/*',
    ])
    expect(
      (await getServerRoutes(configuredEntryPath, { config: { path: '/api/*' } })).map(({ pattern }) => pattern),
    ).toEqual(['/app/*'])
  })

  test.each([
    ['size', { size: 'xlarge' }],
    ['region', { region: 'iad' }],
    ['path', { path: 'api/*' }],
    ['excludedPath', { excludedPath: 'api/*' }],
    ['includedFiles', { includedFiles: 'data/**' as unknown as string[] }],
    ['scale.min', { scale: { min: -1 } }],
    ['scale.max', { scale: { max: 0 } }],
    ['scale', { scale: { min: 3, max: 1 } }],
    ['scale', { scale: { max: 3, target: 2 } as NetlifyServerConfig['scale'] }],
  ])('Fails the build on an invalid %s, as a user error', async (property, config) => {
    const error = await bundleWithConfig(FRAMEWORK_SERVER, config).catch((err: unknown) => err)

    expect((error as Error).message).toMatch(
      new RegExp(`^Netlify Server has a configuration error in the \\[server\\] block on '${property}': `),
    )
    expect((error as FunctionBundlingUserError).customErrorInfo).toEqual({
      type: 'functionsBundling',
      location: { functionName: 'server', runtime: 'js' },
    })
  })

  test('Fails the build on a property the [server] block does not support, as a user error', async () => {
    const error = await bundleWithConfig(FRAMEWORK_SERVER, {
      excludedPaths: '/api/internal',
    } as NetlifyServerConfig).catch((err: unknown) => err)

    expect((error as Error).message).toMatch(
      /^Netlify Server has a configuration error in the \[server\] block: .*excludedPaths/,
    )
    expect((error as FunctionBundlingUserError).customErrorInfo).toEqual({
      type: 'functionsBundling',
      location: { functionName: 'server', runtime: 'js' },
    })
  })

  // Extracts a server archive and returns the contents of every file in it,
  // keyed by its path inside the archive.
  const extractFiles = async (archivePath: string, destDir: string) => {
    const extractDir = join(destDir, 'extracted')

    await mkdir(extractDir, { recursive: true })
    await execa('tar', ['-xzf', archivePath, '-C', extractDir])

    const entries = await readdir(extractDir, { recursive: true, withFileTypes: true })
    const files: Record<string, string> = {}

    for (const entry of entries.filter((entry) => entry.isFile())) {
      const path = join(entry.parentPath, entry.name)

      files[path.slice(extractDir.length + 1)] = await readFile(path, 'utf-8')
    }

    return files
  }

  test('Bundles the files the configuration includes, relative to the base path', async () => {
    const { entryPath, tmpDir } = await writeServer(FRAMEWORK_SERVER)
    const destDir = join(tmpDir, 'out')

    await mkdir(join(tmpDir, 'data'), { recursive: true })
    await writeFile(join(tmpDir, 'data', 'seed.json'), '{"from":"base"}')

    const result = await zipServer(entryPath, destDir, { basePath: tmpDir, config: { includedFiles: ['data/**'] } })
    const files = await extractFiles(result.path, destDir)

    expect(Object.entries(files).find(([path]) => path.endsWith(join('data', 'seed.json')))?.[1]).toBe(
      '{"from":"base"}',
    )
  })

  test('Fails without a base path to resolve configured included files from', async () => {
    const { entryPath, tmpDir } = await writeServer(FRAMEWORK_SERVER)

    await expect(zipServer(entryPath, join(tmpDir, 'out'), { config: { includedFiles: ['data/**'] } })).rejects.toThrow(
      /need a basePath/,
    )
  })

  test('Lets in-source included files replace the configured ones', async () => {
    const { entryPath, tmpDir } = await writeServer(`${FRAMEWORK_SERVER}
export const config = { includedFiles: ['own/**'] }
`)
    const destDir = join(tmpDir, 'out')

    await mkdir(join(tmpDir, 'data'), { recursive: true })
    await writeFile(join(tmpDir, 'data', 'seed.json'), '{"from":"base"}')
    await mkdir(join(dirname(entryPath), 'own'), { recursive: true })
    await writeFile(join(dirname(entryPath), 'own', 'seed.json'), '{"from":"entry"}')

    const result = await zipServer(entryPath, destDir, { basePath: tmpDir, config: { includedFiles: ['data/**'] } })
    const files = Object.entries(await extractFiles(result.path, destDir))

    expect(files.find(([path]) => path.endsWith(join('own', 'seed.json')))?.[1]).toBe('{"from":"entry"}')
    expect(files.find(([path]) => path.endsWith(join('data', 'seed.json')))).toBeUndefined()
  })

  test('Fails the build on an invalid value even when the in-source configuration overrides it', async () => {
    const error = await bundleWithConfig(
      `${FRAMEWORK_SERVER}
export const config = { size: 'small' }
`,
      { size: 'huge' },
    ).catch((err: unknown) => err)

    expect((error as Error).message).toMatch(
      /^Netlify Server has a configuration error in the \[server\] block on 'size': /,
    )
  })
})

describe('Netlify Server without bundling', () => {
  const ESM_FIXTURE = join(FIXTURES_DIR, 'netlify-server-unbundled-esm')
  const TS_FIXTURE = join(FIXTURES_DIR, 'netlify-server-unbundled-ts')

  const extractServer = async (fixture: string, entryFilename: string, unbundled = true) => {
    const { path: tmpDir } = await getTmpDir({ prefix: 'zip-it-test', unsafeCleanup: true })
    const result = await zipServer(join(fixture, 'netlify', 'server', entryFilename), join(tmpDir, 'server'), {
      basePath: fixture,
      featureFlags: { zisi_server_unbundled: unbundled },
    })
    const extractDir = join(tmpDir, 'extracted')

    await mkdir(extractDir, { recursive: true })
    await execa('tar', ['-xzf', result.path, '-C', extractDir])

    return realpath(extractDir)
  }

  // Runs in a Node.js process of its own, since Vitest defines `__filename` and
  // `__dirname` itself, and compiles TypeScript files itself.
  const runServer = async (extractDir: string) => {
    const { stdout } = await execa(execPath, [
      '--input-type=module',
      '--eval',
      `import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

const { func } = await import(pathToFileURL(join(${JSON.stringify(extractDir)}, '___netlify-entry-point.mjs')).href)
const response = await func.default.fetch()
const strippedAtRuntime = process.moduleLoadList.some((name) => name.includes('amaro'))
console.log(JSON.stringify({ body: await response.json(), strippedAtRuntime }))`,
    ])

    return JSON.parse(stdout) as { body: Record<string, unknown>; strippedAtRuntime: boolean }
  }

  const fetchFromServer = async (extractDir: string) => (await runServer(extractDir)).body

  const readMarker = async (extractDir: string) =>
    JSON.parse(await readFile(join(extractDir, '___netlify-server.json'), 'utf-8')) as Record<string, unknown>

  // Stripping at build time needs Node.js 22.13.0.
  const canStripTypes = 'stripTypeScriptTypes' in nodeModule

  // Running a TypeScript file that keeps its name needs Node.js to strip it.
  // eslint-disable-next-line n/no-unsupported-features/node-builtins
  const canRunTypeScript = canStripTypes && Boolean(process.features.typescript)

  const extractArchive = async (tmpDir: string, path: string) => {
    const extractDir = join(tmpDir, 'extracted')

    await mkdir(extractDir)
    await execa('tar', ['-xzf', path, '-C', extractDir])

    return realpath(extractDir)
  }

  const writeServer = async (files: Record<string, string>) => {
    const { path: tmpDir } = await getTmpDir({ prefix: 'zip-it-test', unsafeCleanup: true })

    for (const [path, contents] of Object.entries(files)) {
      await mkdir(dirname(join(tmpDir, path)), { recursive: true })
      await writeFile(join(tmpDir, path), contents)
    }

    return tmpDir
  }

  const zipUnbundled = (tmpDir: string, entry: string) =>
    zipServer(join(tmpDir, 'netlify', 'server', entry), join(tmpDir, 'out'), {
      basePath: tmpDir,
      featureFlags: { zisi_server_unbundled: true },
    })

  test('Ships the files of an ESM server as they are and runs each one from its own path', async () => {
    const extractDir = await extractServer(ESM_FIXTURE, 'index.js')
    const serverFile = join(extractDir, 'netlify', 'server', 'index.js')

    expect(await readFile(join(extractDir, '___netlify-entry-point.mjs'), 'utf-8')).toContain(
      "export * as func from './netlify/server/index.js'",
    )

    for (const path of ['index.js', 'utils/seed.js', 'utils/seed.json']) {
      expect(await readFile(join(extractDir, 'netlify', 'server', path), 'utf-8')).toBe(
        await readFile(join(ESM_FIXTURE, 'netlify', 'server', path), 'utf-8'),
      )
    }

    expect(await readMarker(extractDir)).toEqual({})
    expect(await fetchFromServer(extractDir)).toEqual({
      filename: serverFile,
      dirname: dirname(serverFile),
      requiredJoin: 'function',
      seed: { from: 'utils' },
    })
  })

  test('Keeps a server that includes no other file at its path under the base path', async () => {
    const extractDir = await extractServer(FIXTURE, 'index.js')

    expect(await readFile(join(extractDir, '___netlify-entry-point.mjs'), 'utf-8')).toContain(
      "export * as func from './netlify/server/index.js'",
    )
  })

  test.skipIf(!canStripTypes)(
    'Ships each TypeScript file of a server as a JavaScript file in the same directory, without its types',
    async () => {
      const extractDir = await extractServer(TS_FIXTURE, 'index.ts')
      const serverDir = join(extractDir, 'netlify', 'server')
      const serverFiles = (await readdir(serverDir)).sort()
      const entry = await readFile(join(serverDir, 'index.js'), 'utf-8')
      const original = await readFile(join(TS_FIXTURE, 'netlify', 'server', 'index.ts'), 'utf-8')

      expect(await readFile(join(extractDir, '___netlify-entry-point.mjs'), 'utf-8')).toContain(
        "export * as func from './netlify/server/index.js'",
      )
      expect(serverFiles).toEqual(['greeting.js', 'index.js', 'loader.js', 'punctuation.js', 'suffix.js'])
      expect(entry).toMatch(/from ["']\.\/greeting\.js["']/)
      expect(entry).not.toContain('Greeting')
      expect(await readFile(join(serverDir, 'loader.js'), 'utf-8')).toContain("import('./punctuation.js')")
      expect(await readFile(join(serverDir, 'punctuation.js'), 'utf-8')).toContain("from './suffix.js'")

      // Types become whitespace and `.ts` becomes `.js`, so every line and
      // column stays where it was.
      expect(entry).toHaveLength(original.length)
      expect(await readFile(join(extractDir, 'node_modules', 'shout', 'index.js'), 'utf-8')).toBe(
        await readFile(join(TS_FIXTURE, 'node_modules', 'shout', 'index.js'), 'utf-8'),
      )
      expect(await readMarker(extractDir)).toEqual({})
      expect(await runServer(extractDir)).toEqual({ body: { message: 'HELLO SERVER!' }, strippedAtRuntime: false })
    },
  )

  test.skipIf(!canStripTypes)('Ships .mts and .cts files as .mjs and .cjs files', async () => {
    const tmpDir = await writeServer({
      'package.json': '{}',
      'netlify/server/index.ts': `import { esm } from './esm.mts'
import { cjs } from './cjs.cjs'
import detected from './detected.ts'

export default { fetch: (): Response => Response.json({ cjs, detected: detected.value, esm }) }
`,
      'netlify/server/esm.mts': 'export const esm: string = "esm"\n',
      'netlify/server/cjs.cts': 'const cjs: string = "cjs"\nmodule.exports = { cjs }\n',
      'netlify/server/detected.ts': 'const value: string = "detected"\nmodule.exports = { value }\n',
    })
    const { path } = await zipUnbundled(tmpDir, 'index.ts')
    const extractDir = await extractArchive(tmpDir, path)

    expect((await readdir(join(extractDir, 'netlify', 'server'))).sort()).toEqual([
      'cjs.cjs',
      'detected.js',
      'esm.mjs',
      'index.js',
    ])
    expect(await runServer(extractDir)).toEqual({
      body: { cjs: 'cjs', detected: 'detected', esm: 'esm' },
      strippedAtRuntime: false,
    })
  })

  test.skipIf(!canRunTypeScript)('Keeps the name of a TypeScript file that some code loads with require', async () => {
    const tmpDir = await writeServer({
      'package.json': '{"type":"module"}',
      'netlify/server/index.ts': `import { bridged } from './bridge.cjs'
import { tone } from './tone.cjs'

export default { fetch: (): Response => Response.json({ bridged, tone }) }
`,
      'netlify/server/bridge.cjs': "module.exports = { bridged: require('./tone.cts').tone }\n",
      'netlify/server/tone.cts': "const tone: string = 'warm'\nmodule.exports = { tone }\n",
    })
    const { path } = await zipUnbundled(tmpDir, 'index.ts')
    const extractDir = await extractArchive(tmpDir, path)
    const serverDir = join(extractDir, 'netlify', 'server')

    expect((await readdir(serverDir)).sort()).toEqual(['bridge.cjs', 'index.js', 'tone.cts'])
    expect(await readFile(join(serverDir, 'index.js'), 'utf-8')).toContain("from './tone.cts'")
    expect(await readFile(join(serverDir, 'tone.cts'), 'utf-8')).not.toContain(': string')
    expect(await runServer(extractDir)).toEqual({ body: { bridged: 'warm', tone: 'warm' }, strippedAtRuntime: true })
  })

  test.skipIf(!canRunTypeScript)('Keeps the name of a TypeScript file that a package import points to', async () => {
    const tmpDir = await writeServer({
      'package.json': '{"type":"module","imports":{"#helper":"./netlify/server/helper.ts"}}',
      'netlify/server/index.ts': `import { word } from './helper.ts'
import { viaPackage } from './other.ts'

export default { fetch: (): Response => Response.json({ viaPackage: viaPackage(), word }) }
`,
      'netlify/server/other.ts': "import { word } from '#helper'\n\nexport const viaPackage = (): string => word\n",
      'netlify/server/helper.ts': "export const word: string = 'hello'\n",
    })
    const { path } = await zipUnbundled(tmpDir, 'index.ts')
    const extractDir = await extractArchive(tmpDir, path)
    const serverDir = join(extractDir, 'netlify', 'server')

    expect((await readdir(serverDir)).sort()).toEqual(['helper.ts', 'index.js', 'other.js'])
    expect(await readFile(join(serverDir, 'index.js'), 'utf-8')).toContain("from './helper.ts'")
    expect(await readFile(join(serverDir, 'other.js'), 'utf-8')).toContain("from '#helper'")
    expect(await runServer(extractDir)).toEqual({
      body: { viaPackage: 'hello', word: 'hello' },
      strippedAtRuntime: true,
    })
  })

  test.skipIf(!canRunTypeScript)(
    'Keeps every file a package import resolves to under different conditions',
    async () => {
      const tmpDir = await writeServer({
        'package.json': JSON.stringify({
          type: 'module',
          imports: { '#tone': { require: './netlify/server/tone.cts', default: './netlify/server/tone.mts' } },
        }),
        'netlify/server/index.ts': `import { load } from './bridge.cjs'
import './other.ts'

export default { fetch: async (): Promise<Response> => Response.json(await load()) }
`,
        'netlify/server/bridge.cjs':
          "exports.load = async () => ({ imported: (await import('#tone')).tone, required: require('#tone').tone })\n",
        'netlify/server/other.ts': "import './tone.cts'\n",
        'netlify/server/tone.cts': "const tone: string = 'warm'\nmodule.exports = { tone }\n",
        'netlify/server/tone.mts': "export const tone: string = 'cool'\n",
      })
      const { path } = await zipUnbundled(tmpDir, 'index.ts')
      const extractDir = await extractArchive(tmpDir, path)
      const serverDir = join(extractDir, 'netlify', 'server')

      expect((await readdir(serverDir)).sort()).toEqual(['bridge.cjs', 'index.js', 'other.js', 'tone.cts', 'tone.mts'])
      expect(await runServer(extractDir)).toEqual({
        body: { imported: 'cool', required: 'warm' },
        strippedAtRuntime: true,
      })
    },
  )

  test.skipIf(!canStripTypes)('Renames a TypeScript file that some code requires by its JavaScript name', async () => {
    const tmpDir = await writeServer({
      'package.json': '{"type":"module"}',
      'netlify/server/index.ts': `import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const { word } = require('./util.js')

export default { fetch: (): Response => Response.json({ word }) }
`,
      'netlify/server/util.ts': "export const word: string = 'hello'\n",
    })
    const { path } = await zipUnbundled(tmpDir, 'index.ts')
    const extractDir = await extractArchive(tmpDir, path)

    expect((await readdir(join(extractDir, 'netlify', 'server'))).sort()).toEqual(['index.js', 'util.js'])
    expect(await runServer(extractDir)).toEqual({ body: { word: 'hello' }, strippedAtRuntime: false })
  })

  test.skipIf(!canStripTypes)('Reads a required path as a file path, not a URL', async () => {
    const tmpDir = await writeServer({
      'package.json': '{"type":"module"}',
      'netlify/server/index.ts': `import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const { word } = require('./100%.js')

export default { fetch: (): Response => Response.json({ word }) }
`,
      'netlify/server/100%.ts': "export const word: string = 'hello'\n",
    })
    const { path } = await zipUnbundled(tmpDir, 'index.ts')
    const extractDir = await extractArchive(tmpDir, path)

    expect((await readdir(join(extractDir, 'netlify', 'server'))).sort()).toEqual(['100%.js', 'index.js'])
    expect(await runServer(extractDir)).toEqual({ body: { word: 'hello' }, strippedAtRuntime: false })
  })

  test.skipIf(!canRunTypeScript || platform === 'win32')(
    'Keeps the name of a TypeScript file that an import reaches through a symlink',
    async () => {
      const tmpDir = await writeServer({
        'package.json': '{"type":"module"}',
        'netlify/server/index.ts': `import { word } from './linked.ts'

export default { fetch: (): Response => Response.json({ word }) }
`,
        'netlify/server/impl.ts': "export const word: string = 'hello'\n",
      })

      await symlink('impl.ts', join(tmpDir, 'netlify', 'server', 'linked.ts'))

      const { path } = await zipUnbundled(tmpDir, 'index.ts')
      const extractDir = await extractArchive(tmpDir, path)
      const serverDir = join(extractDir, 'netlify', 'server')

      expect((await readdir(serverDir)).sort()).toEqual(['impl.ts', 'index.js', 'linked.ts'])
      expect(await readFile(join(serverDir, 'index.js'), 'utf-8')).toContain("from './linked.ts'")
      expect(await runServer(extractDir)).toEqual({ body: { word: 'hello' }, strippedAtRuntime: true })
    },
  )

  test.skipIf(!canStripTypes)('Keeps escaped characters when it rewrites an import', async () => {
    const tmpDir = await writeServer({
      'package.json': '{"type":"module"}',
      'netlify/server/index.ts': `import { word } from './it\\'s.ts'

export default { fetch: (): Response => Response.json({ word }) }
`,
      "netlify/server/it's.ts": "export const word: string = 'hello'\n",
    })
    const { path } = await zipUnbundled(tmpDir, 'index.ts')
    const extractDir = await extractArchive(tmpDir, path)

    expect(await readFile(join(extractDir, 'netlify', 'server', 'index.js'), 'utf-8')).toContain("from './it\\'s.js'")
    expect(await runServer(extractDir)).toEqual({ body: { word: 'hello' }, strippedAtRuntime: false })
  })

  test.skipIf(!canStripTypes)(
    'Drops an import that is only used as a type, like the TypeScript compiler does',
    async () => {
      const interfaceSource = 'export interface Greeting {\n  message: string\n}\n'
      const cases = [
        { index: "import { Greeting } from './types.ts'\n", types: interfaceSource },
        { index: "import Greeting from './types.ts'\n", types: 'export default interface Greeting {\n  message: string\n}\n' },
        {
          index: "import { Greeting } from '#types'\n",
          packageJson: '{"type":"module","imports":{"#types":"./netlify/server/types.ts"}}',
          types: interfaceSource,
        },
        // The package has no `Greeting` export, as if it only had it in its types.
        { index: "import { Greeting } from 'shout'\n" },
        // Nothing can load this file, so the import has to go.
        { index: "import { type Greeting } from './missing.d.ts'\n" },
      ]

      for (const { index, packageJson = '{"type":"module"}', types } of cases) {
        const tmpDir = await writeServer({
          'package.json': packageJson,
          'netlify/server/index.ts': `${index}const greeting: Greeting = { message: 'hi' }

export default { fetch: (): Response => Response.json(greeting) }
`,
          'node_modules/shout/index.js': 'export const shout = (text) => text.toUpperCase()\n',
          'node_modules/shout/package.json': '{"name":"shout","type":"module","main":"index.js"}',
          ...(types === undefined ? {} : { 'netlify/server/types.ts': types }),
        })
        const { path } = await zipUnbundled(tmpDir, 'index.ts')
        const extractDir = await extractArchive(tmpDir, path)

        // We don't ship a file that's only imported for its types.
        expect(await readdir(join(extractDir, 'netlify', 'server'))).toEqual(['index.js'])
        expect(await runServer(extractDir)).toEqual({ body: { message: 'hi' }, strippedAtRuntime: false })
      }
    },
  )

  test.skipIf(!canStripTypes)('Keeps the names an import uses as values and drops the others', async () => {
    const index = `import greet, {
  Greeting,
  punctuation,
  Tone,
} from './greeting.ts'
import * as unused from './greeting.ts'
import './setup.ts'

const greeting: Greeting = { message: greet('hi') + punctuation + globalThis.suffix }
const tones: { Tone: Tone } = { Tone: 'warm' }

export default { fetch: (): Response => Response.json({ ...greeting, tone: tones.Tone }) }
`
    const tmpDir = await writeServer({
      'package.json': '{"type":"module"}',
      'netlify/server/index.ts': index,
      'netlify/server/greeting.ts': `export interface Greeting {
  message: string
}
export type Tone = 'warm'
export const punctuation = '!'
export default (text: string) => text.toUpperCase()
`,
      'netlify/server/setup.ts': "globalThis.suffix = '?'\n",
    })
    const { path } = await zipUnbundled(tmpDir, 'index.ts')
    const extractDir = await extractArchive(tmpDir, path)
    const entry = await readFile(join(extractDir, 'netlify', 'server', 'index.js'), 'utf-8')

    expect(entry).toContain("import greet, { punctuation } from")
    expect(entry).not.toContain('unused')
    expect(entry).toContain("import './setup.js'")

    // Every line stays where it was.
    expect(entry.split('\n')).toHaveLength(index.split('\n').length)
    expect(entry.split('\n').indexOf("import './setup.js'")).toBe(index.split('\n').indexOf("import './setup.ts'"))
    expect(await runServer(extractDir)).toEqual({ body: { message: 'HI!?', tone: 'warm' }, strippedAtRuntime: false })
  })

  test.skipIf(!canStripTypes)('Drops the export of a type the file declares or imports', async () => {
    const tmpDir = await writeServer({
      'package.json': '{"type":"module"}',
      'netlify/server/index.ts': `import { greeting } from './greeting.ts'
import * as tone from './tone.ts'
import * as empty from './empty.ts'

export default {
  fetch: (): Response => Response.json({ empty: Object.keys(empty), greeting, tone: Object.keys(tone) }),
}
`,
      'netlify/server/greeting.ts': `import type { Tone } from './tone.ts'

interface Greeting {
  message: string
}
type Options = { tone: Tone }
const greeting: Greeting = { message: 'hi' }

export { Greeting, greeting, Options as GreetingOptions, Tone }
`,
      'netlify/server/tone.ts': "type Tone = 'warm'\nexport default Tone\n",
      'netlify/server/empty.ts': 'interface Empty {}\nexport { Empty }\n',
    })
    const { path } = await zipUnbundled(tmpDir, 'index.ts')

    expect(await runServer(await extractArchive(tmpDir, path))).toEqual({
      body: { empty: [], greeting: { message: 'hi' }, tone: [] },
      strippedAtRuntime: false,
    })
  })

  test.skipIf(!canStripTypes)('Keeps the export of a name that is both a type and a value', async () => {
    const tmpDir = await writeServer({
      'package.json': '{"type":"module"}',
      'netlify/server/index.ts': `import { Tone } from './tone.ts'

export default { fetch: (): Response => Response.json({ tone: Tone.warm }) }
`,
      'netlify/server/tone.ts': "type Tone = 'warm'\nconst Tone = { warm: 'warm' } as const\nexport { Tone }\n",
    })
    const { path } = await zipUnbundled(tmpDir, 'index.ts')

    expect(await runServer(await extractArchive(tmpDir, path))).toEqual({
      body: { tone: 'warm' },
      strippedAtRuntime: false,
    })
  })

  test.skipIf(!canStripTypes)('Fails the build when a file re-exports a type without the type keyword', async () => {
    const interfaceSource = 'export interface Greeting {\n  message: string\n}\n'
    const cases = [
      {
        index: "export { Greeting } from './types.ts'\n",
        message: "'Greeting' is a type exported by './types.ts', so INDEX must export it with the `type` keyword",
        types: interfaceSource,
      },
      {
        index: "import { Greeting } from './types.ts'\nexport { Greeting }\n",
        message: "'Greeting' is a type exported by './types.ts', so INDEX must import it with the `type` keyword",
        types: interfaceSource,
      },
      {
        index: "export { default } from './types.ts'\n",
        message: "The default export of './types.ts' is a type, so INDEX must export it with the `type` keyword",
        types: 'export default interface Greeting {\n  message: string\n}\n',
      },
      {
        index: "export { Greeting } from '#types'\n",
        message: "'Greeting' is a type exported by '#types', so INDEX must export it with the `type` keyword",
        packageJson: '{"type":"module","imports":{"#types":"./netlify/server/types.ts"}}',
        types: interfaceSource,
      },
      // The file exports the type with `export { Greeting }`, which we drop.
      {
        index: "export { Greeting } from './types.ts'\n",
        message: "'Greeting' is a type exported by './types.ts', so INDEX must export it with the `type` keyword",
        types: 'interface Greeting {\n  message: string\n}\nexport { Greeting }\n',
      },
    ]

    for (const { index, message, packageJson = '{"type":"module"}', types } of cases) {
      const tmpDir = await writeServer({
        'package.json': packageJson,
        'netlify/server/index.ts': `${index}export const fetch = () => new Response()\n`,
        'netlify/server/types.ts': types,
      })

      await expect(zipUnbundled(tmpDir, 'index.ts')).rejects.toThrow(
        message.replace('INDEX', join(tmpDir, 'netlify', 'server', 'index.ts')),
      )
    }
  })

  test.skipIf(!canStripTypes)('Lets a file import a name that is both a type and a value', async () => {
    // In the second source, `es-module-lexer` misses `Tone`, so we read the
    // exports with Babel.
    const sources = [
      "export type Tone = 'warm'\nexport const Tone = { warm: 'warm' } as const\n",
      "export type Tone = 'warm'\nexport const other = 1,\n  Tone = { warm: 'warm' } as const\n",
    ]

    for (const source of sources) {
      const tmpDir = await writeServer({
        'package.json': '{"type":"module"}',
        'netlify/server/index.ts': `import { Tone } from './tone.ts'

export default { fetch: (): Response => Response.json({ tone: Tone.warm }) }
`,
        'netlify/server/tone.ts': source,
      })
      const { path } = await zipUnbundled(tmpDir, 'index.ts')

      expect(await runServer(await extractArchive(tmpDir, path))).toEqual({
        body: { tone: 'warm' },
        strippedAtRuntime: false,
      })
    }
  })

  test('Fails the build on a static import of a package it cannot find', async () => {
    const tmpDir = await writeServer({
      'package.json': '{"type":"module"}',
      'netlify/server/index.js': "import { db } from '@/lib/db'\nexport default { db }\n",
      'netlify/server/lib/db.js': 'export const db = {}\n',
    })

    await expect(zipUnbundled(tmpDir, 'index.js')).rejects.toThrow(
      `Cannot find package '@/lib/db', imported from ${join(tmpDir, 'netlify', 'server', 'index.js')}. If it's a path alias from tsconfig.json`,
    )
  })

  test('Ships the AWS SDK with the server, with or without bundling', async () => {
    for (const isUnbundled of [false, true]) {
      const tmpDir = await writeServer({
        'package.json': '{"type":"module"}',
        'netlify/server/index.js':
          "import { client } from '@aws-sdk/client-s3'\n\nexport default { fetch: () => Response.json({ client }) }\n",
        'node_modules/@aws-sdk/client-s3/package.json':
          '{"name":"@aws-sdk/client-s3","type":"module","exports":"./index.js"}',
        'node_modules/@aws-sdk/client-s3/index.js': "export const client = 's3'\n",
      })
      const { path } = await zipServer(join(tmpDir, 'netlify', 'server', 'index.js'), join(tmpDir, 'out'), {
        basePath: tmpDir,
        featureFlags: { zisi_server_unbundled: isUnbundled },
      })
      const extractDir = await extractArchive(tmpDir, path)

      expect(await readFile(join(extractDir, 'node_modules', '@aws-sdk', 'client-s3', 'index.js'), 'utf-8')).toBe(
        "export const client = 's3'\n",
      )
    }
  })

  test.skipIf(!canStripTypes)(
    'Fails the build when a TypeScript file would take the path of another file',
    async () => {
      const tmpDir = await writeServer({
        'package.json': '{"type":"module"}',
        'netlify/server/index.ts': "import './helper.ts'\nimport './other.js'\nexport default {}\n",
        'netlify/server/helper.ts': 'export const a: number = 1\n',
        'netlify/server/other.js': "import './helper.js'\n",
        'netlify/server/helper.js': 'export const b = 2\n',
      })

      await expect(zipUnbundled(tmpDir, 'index.ts')).rejects.toThrow(
        /Cannot strip the types from .+helper\.ts, because .+helper\.js is also included/,
      )
    },
  )

  test.skipIf(!canStripTypes)(
    'Fails the build when a TypeScript file would take the path of an included file',
    async () => {
      const tmpDir = await writeServer({
        'package.json': '{"type":"module"}',
        'netlify/server/index.ts': "import './helper.ts'\nexport default {}\n",
        'netlify/server/helper.ts': 'export const a: number = 1\n',
        'netlify/server/helper.js': 'export const b = 2\n',
      })

      await expect(
        zipServer(join(tmpDir, 'netlify', 'server', 'index.ts'), join(tmpDir, 'out'), {
          basePath: tmpDir,
          config: { includedFiles: ['netlify/server/helper.js'] },
          featureFlags: { zisi_server_unbundled: true },
        }),
      ).rejects.toThrow(/Cannot strip the types from .+helper\.ts, because .+helper\.js is also included/)
    },
  )

  test.skipIf(!canStripTypes)('Fails the build on TypeScript syntax that Node.js cannot strip', async () => {
    const tmpDir = await writeServer({
      'package.json': '{"type":"module"}',
      'netlify/server/index.ts': "enum Tone { Warm = 'warm' }\nexport default { tone: Tone.Warm }\n",
    })

    await expect(zipUnbundled(tmpDir, 'index.ts')).rejects.toThrow(
      /Could not strip the types from .+index\.ts\. .*enum is not supported/,
    )
  })

  test('Fails the build as a user error when Node.js cannot strip types', async () => {
    const tmpDir = await writeServer({
      'package.json': '{"type":"module"}',
      'netlify/server/index.ts': 'export default {}\n',
    })
    const descriptor = Object.getOwnPropertyDescriptor(nodeModule, 'stripTypeScriptTypes')

    // We remove it to act like Node.js 22.12.0, which doesn't have it.
    Reflect.deleteProperty(nodeModule, 'stripTypeScriptTypes')

    try {
      const error = await zipUnbundled(tmpDir, 'index.ts').catch((err: unknown) => err)

      expect((error as Error).message).toBe(
        `TypeScript support in Netlify Server needs Node.js 22.13.0 or later, but this build runs Node.js ${process.versions.node}. Upgrade Node.js and try again.`,
      )
      expect((error as FunctionBundlingUserError).customErrorInfo).toEqual({
        type: 'functionsBundling',
        location: { bundler: 'nft', functionName: 'server', runtime: 'js' },
      })
    } finally {
      if (descriptor !== undefined) {
        Object.defineProperty(nodeModule, 'stripTypeScriptTypes', descriptor)
      }
    }
  })

  test('Fails the build on a static relative import that is not the full path of a file', async () => {
    for (const specifier of ['./helper', './helper.ts', './utils']) {
      const tmpDir = await writeServer({
        'package.json': '{"type":"module"}',
        'netlify/server/index.js': `import { a } from '${specifier}'\nexport default { a }\n`,
        'netlify/server/helper.js': 'export const a = 1\n',
        'netlify/server/utils/index.js': 'export const a = 1\n',
      })

      await expect(zipUnbundled(tmpDir, 'index.js')).rejects.toThrow(
        `Cannot find '${specifier}', imported from ${join(tmpDir, 'netlify', 'server', 'index.js')}.`,
      )
    }
  })

  test('Leaves a dynamic import of a missing file to the code that makes it', async () => {
    const tmpDir = await writeServer({
      'package.json': '{"type":"module"}',
      'netlify/server/index.js':
        "const local = await import('./local.js').catch(() => null)\nexport default { fetch: () => Response.json({ local }) }\n",
    })

    await expect(zipUnbundled(tmpDir, 'index.js')).resolves.toBeDefined()
  })

  test('Bundles the local imports into the entry file without the feature flag', async () => {
    const extractDir = await extractServer(ESM_FIXTURE, 'index.js', false)
    const files = await readdir(extractDir, { recursive: true })

    expect(await readFile(join(extractDir, '___netlify-entry-point.mjs'), 'utf-8')).toMatch(/index\.mjs'$/)
    expect(files.some((path) => path.endsWith('seed.js'))).toBe(false)
  })
})
