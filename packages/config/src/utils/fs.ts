import { stat } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'

/**
 * Whether `path` exists and is a directory. Returns `false` when the path does
 * not exist, but re-throws any other error (e.g. permission issues).
 */
export const isDirectory = async function (path: string): Promise<boolean> {
  try {
    return (await stat(path)).isDirectory()
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      return false
    }
    throw error
  }
}

/** The closest `name` of this type in `cwd` or its parents, following symlinks. Unreadable paths are skipped. */
export const findUp = async function (
  name: string,
  cwd: string,
  type: 'file' | 'directory' = 'file',
): Promise<string | undefined> {
  for (let directory = resolve(cwd); ; directory = dirname(directory)) {
    const path = join(directory, name)
    const stats = await stat(path).catch(() => undefined)
    if (type === 'file' ? stats?.isFile() : stats?.isDirectory()) {
      return path
    }
    if (dirname(directory) === directory) {
      return undefined
    }
  }
}
