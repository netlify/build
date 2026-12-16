import { existsSync } from 'fs'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'fs/promises'
import { tmpdir } from 'os'
import { join } from 'path'

import { DEV_EVENTS, EVENTS, applyMutations, cleanupConfig, restoreConfig, updateConfig } from '@netlify/config'
import { parse } from 'smol-toml'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

test('EVENTS and DEV_EVENTS list the build events in order', () => {
  expect(EVENTS).toMatchInlineSnapshot(`
    [
      "onPreBuild",
      "onBuild",
      "onPostBuild",
      "onSuccess",
      "onError",
      "onEnd",
    ]
  `)
  expect(DEV_EVENTS).toMatchInlineSnapshot(`
    [
      "onPreDev",
      "onDev",
    ]
  `)
})

test('cleanupConfig() keeps only properties that are safe to print', () => {
  expect(
    cleanupConfig({
      build: {
        // @ts-expect-error: `cleanupConfig`'s types, inferred from JavaScript, miss most properties
        base: '/repo',
        command: 'npm run build',
        commandOrigin: 'config',
        environment: { SECRET_TOKEN: 'secret', BRANCH: 'main', URL: 'https://example.com', CUSTOM: 'value' },
        edge_functions: '/repo/netlify/edge-functions',
        ignore: 'false',
        processing: { css: { bundle: true } },
        publish: '/repo/dist',
        publishOrigin: 'default',
        services: { secretService: 'secret' },
      },
      // @ts-expect-error: `cleanupConfig`'s types, inferred from JavaScript, miss most properties
      plugins: [{ package: 'plugin', origin: 'config', inputs: { enabled: true, apiKey: 'secret', count: 3 } }],
      functions: { '*': { node_bundler: 'esbuild' } },
      functionsDirectory: '/repo/netlify/functions',
      baseRelDir: true,
      headers: [],
      redirects: [],
      images: { remote_images: ['https://example.com/*'] },
    }),
  ).toMatchInlineSnapshot(`
    {
      "baseRelDir": true,
      "build": {
        "base": "/repo",
        "command": "npm run build",
        "commandOrigin": "config",
        "edge_functions": "/repo/netlify/edge-functions",
        "environment": [
          "SECRET_TOKEN",
          "CUSTOM",
        ],
        "ignore": "false",
        "processing": {
          "css": {
            "bundle": true,
          },
        },
        "publish": "/repo/dist",
        "publishOrigin": "default",
      },
      "functions": {
        "*": {
          "node_bundler": "esbuild",
        },
      },
      "functionsDirectory": "/repo/netlify/functions",
      "plugins": [
        {
          "inputs": {
            "enabled": true,
          },
          "origin": "config",
          "package": "plugin",
        },
      ],
    }
  `)
})

test('applyMutations() applies top-level functions properties to all functions', () => {
  expect(
    applyMutations({ functions: { '*': { included_files: ['a'] } } }, [
      { keys: ['functions', 'node_bundler'], value: 'esbuild', event: 'onBuild' },
      { keys: ['functions', 'api'], value: { included_files: ['b'] }, event: 'onBuild' },
      { keys: ['functions', 'api', 'external_node_modules'], value: ['c'], event: 'onBuild' },
    ]),
  ).toMatchInlineSnapshot(`
    {
      "functions": {
        "*": {
          "included_files": [
            "a",
          ],
          "node_bundler": "esbuild",
        },
        "api": {
          "external_node_modules": [
            "c",
          ],
          "included_files": [
            "b",
          ],
        },
      },
    }
  `)
})

let buildDir: string

beforeEach(async () => {
  buildDir = await mkdtemp(join(tmpdir(), 'netlify-config-'))
})

afterEach(async () => {
  await rm(buildDir, { recursive: true, force: true })
})

const writeSiteFiles = async (files: Record<string, string>) => {
  await Promise.all(Object.entries(files).map(([name, content]) => writeFile(join(buildDir, name), content)))
  return {
    buildDir,
    configPath: join(buildDir, 'netlify.toml'),
    headersPath: join(buildDir, '_headers'),
    redirectsPath: join(buildDir, '_redirects'),
  }
}

const COMMAND_MUTATION = { keys: ['build', 'command'], value: 'npm test', event: 'onPreBuild' }
const CONTEXT = { context: 'production', branch: 'main' }

test('restoreConfig() deletes files that did not exist before updateConfig(), ignoring older backups', async () => {
  const paths = await writeSiteFiles({})
  const backupDir = join(buildDir, '.netlify/deploy')
  await mkdir(backupDir, { recursive: true })
  await Promise.all(['netlify.toml', '_headers', '_redirects'].map((name) => writeFile(join(backupDir, name), 'old')))

  // @ts-expect-error: `updateConfig`'s types, inferred from JavaScript, require `logs` and `featureFlags`
  await updateConfig([COMMAND_MUTATION], { ...paths, ...CONTEXT })
  expect(existsSync(paths.configPath)).toBe(true)
  // As the build may do after updateConfig().
  await writeFile(paths.headersPath, '/path\n  X-Test: one\n')
  await writeFile(paths.redirectsPath, '/one /two\n')

  await restoreConfig([COMMAND_MUTATION], paths)
  expect(existsSync(paths.configPath)).toBe(false)
  expect(existsSync(paths.headersPath)).toBe(false)
  expect(existsSync(paths.redirectsPath)).toBe(false)
})

test('updateConfig() writes to outputConfigPath, leaving configPath as it is', async () => {
  const original = '[build]\ncommand = "npm run build"\n'
  const paths = await writeSiteFiles({ 'netlify.toml': original })
  const outputConfigPath = join(buildDir, 'output.toml')

  // @ts-expect-error: `updateConfig`'s types, inferred from JavaScript, require `logs` and `featureFlags`
  await updateConfig([COMMAND_MUTATION], { ...paths, ...CONTEXT, outputConfigPath })

  expect(await readFile(paths.configPath, 'utf8')).toBe(original)
  expect(parse(await readFile(outputConfigPath, 'utf8'))).toMatchObject({ build: { command: 'npm test' } })
})

test('updateConfig() writes redirects without their default values', async () => {
  const paths = await writeSiteFiles({ _redirects: '/one /two\n/three /four 200\n' })

  // @ts-expect-error: `updateConfig`'s types, inferred from JavaScript, require `logs` and `featureFlags`
  await updateConfig([COMMAND_MUTATION], { ...paths, ...CONTEXT })

  expect(parse(await readFile(paths.configPath, 'utf8'))).toHaveProperty('redirects', [
    { from: '/one', to: '/two' },
    { from: '/three', to: '/four', status: 200 },
  ])
})

test('updateConfig() flushes pending output before printing warnings', async () => {
  const paths = await writeSiteFiles({ _redirects: 'not a valid redirect line\n' })
  const stderrLengthsAtFlush: number[] = []
  const flush = vi.fn(() => stderrLengthsAtFlush.push(logs.stderr.length))
  const logs = { stdout: [] as string[], stderr: [] as string[], outputFlusher: { flush } }

  // @ts-expect-error: `updateConfig`'s types, inferred from JavaScript, require `featureFlags`
  await updateConfig([COMMAND_MUTATION], { ...paths, ...CONTEXT, logs })

  expect(logs.stderr.join('\n')).toContain('Warning: some redirects have syntax errors')
  expect(stderrLengthsAtFlush[0]).toBe(0)
})
