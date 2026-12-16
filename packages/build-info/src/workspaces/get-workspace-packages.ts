import { type PackageJson } from 'pkg-types'
import picomatch from 'picomatch'

import { DirType } from '../file-system.js'
import type { Project } from '../project.js'

import type { WorkspacePackage } from './detect-workspace.js'

const negatedPattern = /^!*/

/** Split a workspace pattern into its negation flag and the pattern without a leading `!` or `./` */
function parseNegatedPattern(pattern: string): { negate: boolean; pattern: string } {
  const negations = negatedPattern.exec(pattern)?.[0].length ?? 0
  return { negate: negations % 2 === 1, pattern: pattern.slice(negations).replace(/^\.\//, '') }
}

// Loose match of any glob characters
const globSegment = /[*?[{(]/
// Matches {foo,bar}
const commaBraces = /\{([^{}]*,[^{}]*)\}/

function expandBraces(pattern: string): string[] {
  const match = commaBraces.exec(pattern)
  if (!match) {
    return [pattern]
  }
  const [full, list] = match
  const parts = list.split(',')
  return [...new Set(parts.flatMap((item) => expandBraces(pattern.replace(full, () => item))))]
}

/** Get the base directory out of a glob pattern */
function getDirFromPattern(pattern: string): {
  dir: string
  /** @example '**' | '*' */
  depth?: string
} {
  const parts = pattern.split('/').filter(Boolean)
  const index = parts.findIndex((part) => globSegment.test(part))
  if (index === -1) {
    return { dir: pattern }
  }
  const depth = parts[index] === '**' ? '**' : '*'
  return { dir: parts.slice(0, index).join('/'), depth }
}

export type identifyPackageFn = (options: {
  project: Project
  entry: string
  type: DirType
  packagePath: string
  directory: string
}) => Promise<WorkspacePackage | null>

const defaultIdentifyPackage: identifyPackageFn = async ({ entry, project, directory, packagePath }) => {
  if (entry === 'package.json') {
    const pkg: WorkspacePackage = { path: packagePath }

    try {
      const { name } = await project.fs.readJSON<PackageJson>(project.fs.join(directory, entry))
      pkg.name = name
    } catch {
      // noop
    }
    return pkg
  }

  return null
}

/** Find all packages inside a provided directory */
export async function findPackages(
  project: Project,
  /**
   * The relative directory it should start checking.
   * If a jsWorkspaceRoot is set it will join it with it otherwise it tries to resolve based on the root
   */
  dir: string,
  /** A function that identifies if a directory is a package. By default it checks if it has a package.json */
  identifyPackage: identifyPackageFn,
  /** The depth to look. It can be either a single star `*` for one directory depth or a `**` for deep checking */
  depth?: string,
) {
  let content: Record<string, DirType> = {}
  const startDir = project.jsWorkspaceRoot
    ? project.fs.resolve(project.jsWorkspaceRoot, dir)
    : project.root
      ? project.fs.resolve(project.root, dir)
      : project.fs.resolve(dir)
  try {
    content = await project.fs.readDir(startDir, true)
  } catch {
    // noop
  }

  // eslint-disable-next-line @typescript-eslint/no-unnecessary-type-assertion -- ESLint sees a looser type than tsc here
  const foundPromises = Object.entries(content).map(async ([part, type]) => {
    const identified = await identifyPackage({ entry: part, type, packagePath: dir, directory: startDir, project })
    if (identified) {
      return [identified]
    }

    if (depth && type === 'directory') {
      return findPackages(project, project.fs.join(dir, part), identifyPackage, depth === '**' ? depth : undefined)
    }
    return []
  }) as Promise<WorkspacePackage[]>[]

  const found = await Promise.all(foundPromises)
  return found.flat()
}

/** Get a list of all workspace package paths (absolute paths) */
export async function getWorkspacePackages(project: Project, patterns: string[] = []): Promise<WorkspacePackage[]> {
  if (!patterns?.length) {
    return []
  }

  const parsed = patterns.map(parseNegatedPattern)

  // perform a parallel detection of all workspace packages
  // eslint-disable-next-line @typescript-eslint/no-unnecessary-type-assertion -- ESLint sees a looser type than tsc here
  const results = (
    await Promise.all(
      parsed.flatMap(({ negate, pattern }) => {
        if (negate) {
          return []
        }
        return expandBraces(pattern).map((expanded) => {
          const { dir, depth } = getDirFromPattern(expanded)
          return findPackages(project, dir, defaultIdentifyPackage, depth)
        })
      }),
    )
  )
    .flat() // flatten the nested array
    .filter(Boolean) as WorkspacePackage[] // filter out the negate patterns

  // initially add all results to the set
  // and filter out then the negated patterns
  const filtered = new Map<string, WorkspacePackage>()
  const matchers = parsed.map(({ negate, pattern }) => ({ negate, isMatch: picomatch(pattern, { windows: true }) }))

  for (const result of results) {
    for (const { negate, isMatch } of matchers) {
      if (isMatch(result.path)) {
        filtered.set(project.fs.join(result.path), result)
        if (negate) {
          filtered.delete(project.fs.join(result.path))
        }
      }
    }
  }

  return [...filtered.values()]
}
