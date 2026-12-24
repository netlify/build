import { lstat, realpath, rm } from 'fs/promises'

import { getCacheDir } from './dir.js'
import { moveCacheFile, hasFiles } from './fs.js'
import { list } from './list.js'
import { getManifestInfo, writeManifest, removeManifest, isExpired } from './manifest.js'
import { checkSrcPath, parsePath } from './path.js'
import { safeGetCwd } from './utils/cwd.js'

export { getCacheDir } from './dir.js'
export { list } from './list.js'

// Cache a file
const saveOne = async function (
  path,
  {
    move = DEFAULT_MOVE,
    ttl = DEFAULT_TTL,
    digests = [],
    cacheDir,
    cwd: cwdOpt,
  }: {
    cacheDir?: string
    cwd?: string
    move?: boolean
    ttl?: number
    digests?: string[]
  } = {},
) {
  const { srcPath, cachePath } = await parsePath({ path, cacheDir, cwdOpt })

  if (!(await hasFiles(srcPath))) {
    return false
  }

  const { manifestInfo, identical } = await getManifestInfo({ cachePath, move, ttl, digests })
  if (identical) {
    return true
  }

  // A symlinked path caches its contents, not the link
  const contentPath = await realpath(srcPath)
  const isLink = (await lstat(srcPath)).isSymbolicLink()
  const cwd = await safeGetCwd(cwdOpt)
  checkSrcPath(contentPath, cwd === '' ? cwd : await realpath(cwd))

  await rm(cachePath, { force: true, recursive: true, maxRetries: 3 })
  // Moving a symlink copies its contents then removes the link, leaving its target untouched
  await moveCacheFile(contentPath, cachePath, move && !isLink)
  if (move && isLink) {
    await rm(srcPath)
  }
  await writeManifest(manifestInfo)

  return true
}

// Restore a cached file
const restoreOne = async function (
  path,
  {
    move = DEFAULT_MOVE,
    cacheDir,
    cwd: cwdOpt,
  }: {
    cacheDir?: string
    cwd?: string
    move?: boolean
  } = {},
) {
  const { srcPath, cachePath } = await parsePath({ path, cacheDir, cwdOpt })

  if (!(await hasFiles(cachePath))) {
    return false
  }

  if (await isExpired(cachePath)) {
    return false
  }

  await rm(srcPath, { force: true, recursive: true, maxRetries: 3 })
  await moveCacheFile(cachePath, srcPath, move)

  return true
}

// Remove the cache of a file
const removeOne = async function (
  path,
  {
    cacheDir,
    cwd: cwdOpt,
  }: {
    cacheDir?: string
    cwd?: string
  } = {},
) {
  const { cachePath } = await parsePath({ path, cacheDir, cwdOpt })

  if (!(await hasFiles(cachePath))) {
    return false
  }

  await rm(cachePath, { force: true, recursive: true, maxRetries: 3 })
  await removeManifest(cachePath)

  return true
}

// Check if a file is cached
const hasOne = async function (
  path,
  {
    cacheDir,
    cwd: cwdOpt,
  }: {
    cacheDir?: string
    cwd?: string
  } = {},
) {
  const { cachePath } = await parsePath({ path, cacheDir, cwdOpt })

  return (await hasFiles(cachePath)) && !(await isExpired(cachePath))
}

const DEFAULT_MOVE = false
const DEFAULT_TTL = undefined

// Allow each of the main functions to take either a single path or an array of
// paths as arguments
const allowMany = async function (func, paths, ...args) {
  if (!Array.isArray(paths)) {
    return func(paths, ...args)
  }

  const results = await Promise.all(paths.map((path) => func(path, ...args)))
  return results.some(Boolean)
}

export const save = allowMany.bind(null, saveOne)
export const restore = allowMany.bind(null, restoreOne)
export const remove = allowMany.bind(null, removeOne)
export const has = allowMany.bind(null, hasOne)

// Change `opts` default values
export const bindOpts = function (opts) {
  return {
    save: (paths, optsA) => save(paths, { ...opts, ...optsA }),
    restore: (paths, optsA) => restore(paths, { ...opts, ...optsA }),
    remove: (paths, optsA) => remove(paths, { ...opts, ...optsA }),
    has: (paths, optsA) => has(paths, { ...opts, ...optsA }),
    list: (optsA) => list({ ...opts, ...optsA }),
    getCacheDir: (optsA) => getCacheDir({ ...opts, ...optsA }),
  }
}
