import { promises as fs } from 'fs'
import { basename, join } from 'path'

import { up as walkUp } from 'empathic/walk'

export interface PackageJson {
  name?: string
  version?: string
  dependencies?: Record<string, string>
  peerDependencies?: Record<string, string>
  peerDependenciesMeta?: Record<string, { optional?: boolean }>
  optionalDependencies?: Record<string, string>
  devDependencies?: Record<string, string>
  files?: string[]
  gypfile?: boolean
  binary?: boolean
  type?: 'module' | 'commonjs'
}

export interface PackageJsonFile {
  contents: PackageJson
  path: string
}

export const getClosestPackageJson = async (resolveDir: string, boundary?: string): Promise<PackageJsonFile | null> => {
  let packageJsonPath: string | undefined

  for (const directory of walkUp(resolveDir, { last: boundary })) {
    // We stop traversing if we're about to leave the boundaries of any
    // node_modules directory.
    if (basename(directory) === 'node_modules') {
      break
    }

    const path = join(directory, 'package.json')
    try {
      const stats = await fs.stat(path)
      if (stats.isFile()) {
        packageJsonPath = path
        break
      }
    } catch {
      // do nothing, continue searching
    }
  }

  if (packageJsonPath === undefined) {
    return null
  }

  const packageJson = await readPackageJson(packageJsonPath)

  return {
    contents: packageJson,
    path: packageJsonPath,
  }
}

// Retrieve the `package.json` of a specific project or module
export const getPackageJson = async function (srcDir: string): Promise<PackageJson> {
  const result = await getClosestPackageJson(srcDir)

  return result?.contents ?? {}
}

export const getPackageJsonIfAvailable = async (srcDir: string): Promise<PackageJson> => {
  try {
    const packageJson = await getPackageJson(srcDir)

    return packageJson
  } catch {
    return {}
  }
}

export const readPackageJson = async (path: string) => {
  try {
    // The path depends on the user's build, i.e. must be dynamic
    const packageJson = JSON.parse(await fs.readFile(path, 'utf8')) as Record<string, unknown>

    return sanitizePackageJson(packageJson)
  } catch (error) {
    throw new Error(`${path} is invalid JSON: ${(error as Error).message}`)
  }
}

const sanitizeFiles = (files: unknown): string[] | undefined => {
  if (!Array.isArray(files)) {
    return undefined
  }

  return files.filter((file) => typeof file === 'string')
}

export const sanitizePackageJson = (packageJson: Record<string, unknown>): PackageJson => ({
  ...packageJson,
  files: sanitizeFiles(packageJson.files),
})
