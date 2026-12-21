import { existsSync } from 'fs'
import { readFile } from 'fs/promises'
import { join } from 'path'

import { restoreConfig, updateConfig } from '@netlify/config'
import * as fc from 'fast-check'
import { stringify } from 'smol-toml'
import { expect, test } from 'vitest'

import { resolveSite, withTempDir } from './helpers.js'

interface Mutation {
  keys: string[]
  value: unknown
  event: string
}

// Loosely typed so the properties don't depend on types the rewrite changes.
const update = updateConfig as unknown as (mutations: Mutation[], options: Record<string, unknown>) => Promise<void>
const restore = restoreConfig as unknown as (mutations: Mutation[], options: Record<string, unknown>) => Promise<void>

const RUNS = { numRuns: 30 }
const FILES = ['netlify.toml', '_headers', '_redirects'] as const

// Blank values are dropped when the file is written.
const nonBlank = fc.string({ minLength: 1 }).filter((value) => value.trim() !== '')
const word = fc.stringMatching(/^[a-z][a-z0-9]{0,5}$/)
const urlPath = word.map((segment) => `/${segment}`)
const variableName = fc.stringMatching(/^[A-Z][A-Z_]{0,7}$/)

const mutation = fc.oneof(
  nonBlank.map((value) => ({ keys: ['build', 'command'], value, event: 'onPreBuild' })),
  word.map((value) => ({ keys: ['build', 'publish'], value, event: 'onPreBuild' })),
  fc.tuple(variableName, nonBlank).map(([name, value]) => ({
    keys: ['build', 'environment', name],
    value,
    event: 'onPreBuild',
  })),
  fc
    .array(fc.record({ from: urlPath, to: urlPath }), { minLength: 1, maxLength: 2 })
    .map((value) => ({ keys: ['redirects'], value, event: 'onPreBuild' })),
)

// A site whose files are all valid, with the rules of `_headers` and `_redirects`.
const site = fc.record(
  {
    config: fc.record(
      {
        build: fc.record({ command: nonBlank, publish: word }, { requiredKeys: [] }),
        // Context properties take priority over `build` ones. Written under `build`, because `updateConfig()` loses
        // a context entry's top-level `command` when it adds the mutations to the entry's `build`.
        context: fc.record({ production: fc.record({ build: fc.record({ command: nonBlank }) }) }),
      },
      { requiredKeys: [] },
    ),
    headers: fc.array(fc.record({ for: urlPath, name: fc.stringMatching(/^X-[A-Z][a-z]{0,5}$/), value: word }), {
      minLength: 1,
      maxLength: 2,
    }),
    redirects: fc.array(fc.record({ from: urlPath, to: urlPath }), { minLength: 1, maxLength: 2 }),
  },
  { requiredKeys: [] },
)

type Site = typeof site extends fc.Arbitrary<infer T> ? T : never

const toFiles = ({ config, headers, redirects }: Site): Partial<Record<(typeof FILES)[number], string>> => ({
  ...(config && { 'netlify.toml': stringify(config) }),
  ...(headers && { _headers: headers.map(({ for: path, name, value }) => `${path}\n  ${name}: ${value}\n`).join('') }),
  ...(redirects && { _redirects: redirects.map(({ from, to }) => `${from} ${to}\n`).join('') }),
})

// Files with any content, which only need to be restored as they were.
const anyFiles = fc.record(
  { 'netlify.toml': site.map(({ config }) => stringify(config ?? {})), _headers: fc.string(), _redirects: fc.string() },
  { requiredKeys: [] },
)

const paths = (dir: string) => ({
  buildDir: dir,
  configPath: join(dir, 'netlify.toml'),
  headersPath: join(dir, '_headers'),
  redirectsPath: join(dir, '_redirects'),
})

const CONTEXT = { context: 'production', branch: 'main' }

test('updateConfig() backs up the site files and deletes _headers and _redirects, and restoreConfig() undoes it', async () => {
  await fc.assert(
    fc.asyncProperty(
      fc.oneof(site.map(toFiles), anyFiles),
      fc.array(mutation, { maxLength: 3 }),
      async (files, mutations) => {
        await withTempDir(files, async (dir) => {
          const logs = { stdout: [], stderr: [] }
          await update(mutations, { ...paths(dir), ...CONTEXT, logs })
          if (mutations.length !== 0) {
            for (const name of FILES) {
              const backup = join(dir, '.netlify/deploy', name)
              expect(existsSync(backup) ? await readFile(backup, 'utf8') : undefined).toBe(files[name])
            }
            // Merged into `netlify.toml` instead.
            expect(existsSync(join(dir, '_headers'))).toBe(false)
            expect(existsSync(join(dir, '_redirects'))).toBe(false)
          }

          await restore(mutations, paths(dir))
          for (const name of FILES) {
            const path = join(dir, name)
            expect(existsSync(path) ? await readFile(path, 'utf8') : undefined).toBe(files[name])
          }
        })
      },
    ),
    RUNS,
  )
})

const lastValue = (mutations: Mutation[], keys: string[]) =>
  mutations.findLast((mutation) => mutation.keys.join('.') === keys.join('.'))?.value

test('After updateConfig(), resolveConfig() reads the mutations, then the original files', async () => {
  await fc.assert(
    fc.asyncProperty(site, fc.array(mutation, { minLength: 1, maxLength: 3 }), async (siteFiles, mutations) => {
      const { config, buildDir } = await withTempDir(toFiles(siteFiles), async (dir) => {
        await update(mutations, { ...paths(dir), ...CONTEXT, logs: { stdout: [], stderr: [] } })
        return resolveSite(dir, CONTEXT)
      })
      const { build, headers, redirects } = config as unknown as {
        build: { command?: string; environment: Record<string, string>; publish: string }
        headers: { for: string; values: Record<string, string> }[]
        redirects: { from?: unknown; to?: unknown }[]
      }
      const { config: fileConfig = {} } = siteFiles

      expect(build.command).toBe(
        lastValue(mutations, ['build', 'command']) ??
          fileConfig.context?.production.build.command ??
          fileConfig.build?.command,
      )
      const publish = (lastValue(mutations, ['build', 'publish']) as string | undefined) ?? fileConfig.build?.publish
      expect(build.publish).toBe(join(buildDir, publish ?? ''))
      for (const { keys } of mutations) {
        if (keys[1] === 'environment') expect(build.environment[keys[2] ?? '']).toBe(lastValue(mutations, keys))
      }

      const mutatedRedirects = (lastValue(mutations, ['redirects']) ?? []) as { from: string; to: string }[]
      for (const { from, to } of [...(siteFiles.redirects ?? []), ...mutatedRedirects]) {
        expect(redirects.some((redirect) => redirect.from === from && redirect.to === to)).toBe(true)
      }
      for (const { for: path, name, value } of siteFiles.headers ?? []) {
        expect(headers.some((header) => header.for === path && header.values[name] === value)).toBe(true)
      }
    }),
    RUNS,
  )
})
