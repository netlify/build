import { mkdtemp, rm, writeFile } from 'fs/promises'
import { tmpdir } from 'os'
import { join } from 'path'

import { resolveConfig } from '@netlify/config'

import { asConfig } from '../helpers/result.js'

export type Path = (string | number)[]

export const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

export const getPath = (value: unknown, path: Path): unknown =>
  path.reduce<unknown>(
    (parent, key) =>
      isPlainObject(parent) || Array.isArray(parent) ? (parent as Record<string, unknown>)[key] : undefined,
    value,
  )

export const withTempDir = async <T>(files: Record<string, string>, run: (dir: string) => Promise<T>) => {
  const dir = await mkdtemp(join(tmpdir(), 'netlify-config-property-'))
  try {
    await Promise.all(Object.entries(files).map(([name, content]) => writeFile(join(dir, name), content)))
    return await run(dir)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
}

// Loosely typed so the properties don't depend on types the rewrite changes.
const resolve = resolveConfig as unknown as (options: Record<string, unknown>) => Promise<unknown>

// An isolated site: no git repository, no API, nothing printed.
export const resolveSite = async (dir: string, options: Record<string, unknown> = {}) =>
  asConfig(
    await resolve({
      cwd: dir,
      repositoryRoot: dir,
      context: 'production',
      branch: 'main',
      offline: true,
      buffer: true,
      ...options,
    }),
  )
