import { execFileSync } from 'child_process'

import { patchCoordinates } from '@mattbusel/throng-review/coordinates'

import { git } from './exec.js'

// Return the list of modified|created|deleted files according to git, between
// the `base` commit and the `HEAD`
export const getDiffFiles = function (base, head, cwd) {
  const stdout = git(['diff', '--name-status', '--no-renames', `${base}...${head}`], cwd)
  const files = stdout.split('\n').map(getDiffFile).filter(Boolean)

  const modifiedFiles = getFilesByType(files, 'M')
  const createdFiles = getFilesByType(files, 'A')
  const deletedFiles = getFilesByType(files, 'D')
  return { modifiedFiles, createdFiles, deletedFiles }
}

// Parse each `git diff` line
const getDiffFile = function (line) {
  const result = DIFF_FILE_REGEXP.exec(line)

  // Happens for example when `base` is invalid
  if (result === null) {
    return
  }

  const [, type, filepath] = result
  return { type, filepath }
}

const DIFF_FILE_REGEXP = /([ADM])\s+(.*)/

const getFilesByType = function (files, type) {
  return files.filter((file) => file.type === type).map(getFilepath)
}

const getFilepath = function ({ filepath }) {
  return filepath
}

// Do not run through the shared memoizer: storing complete patches for
// hundreds of files would keep the source text in memory for the entire build.
export const getChangedLines = function (base: string, head: string, cwd: string | undefined, path: string) {
  if (!path) {
    throw new TypeError('Expected a repository-relative file path')
  }

  let patch: string
  try {
    patch = execFileSync(
      'git',
      [
        'diff',
        '--no-ext-diff',
        '--no-textconv',
        '--no-color',
        '--no-renames',
        '--unified=0',
        '--end-of-options',
        `${base}...${head}`,
        '--',
        `:(top,literal)${path}`,
      ],
      { cwd, stdio: 'pipe', encoding: 'utf8', maxBuffer: 1024 * 1024 },
    )
  } catch {
    // execFileSync errors include captured stdout, which can contain source text.
    throw new Error('Could not read the file diff within the 1 MiB limit')
  }
  if (patch.includes('\ndiff --git ')) {
    throw new Error('Expected one changed file')
  }

  const added: number[] = []
  const removed: number[] = []
  for (const row of patchCoordinates(patch)) {
    if (row.type === 'added') {
      added.push(row.newLine)
    } else if (row.type === 'removed') {
      removed.push(row.oldLine)
    }
  }
  return { added, removed }
}
