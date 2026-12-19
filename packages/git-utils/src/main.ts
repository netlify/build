import { resolve } from 'path'

import { getCommits } from './commits.js'
import { getChangedLines, getDiffFiles } from './diff.js'
import { fileMatch } from './match.js'
import { getBase, getHead } from './refs.js'
import { getLinesOfCode } from './stats.js'

// Main entry point to the git utilities
export const getGitUtils = function ({
  base,
  head,
  cwd,
}: {
  base?: string
  head?: string
  cwd?: string
} = {}) {
  const repoDir = resolve(cwd ?? '.')
  const headA = getHead(repoDir, head)
  const baseA = getBase(base, headA, repoDir)
  const { modifiedFiles, createdFiles, deletedFiles } = getDiffFiles(baseA, headA, repoDir)
  const commits = getCommits(baseA, headA, repoDir)
  const linesOfCode = getLinesOfCode(baseA, headA, repoDir)
  const fileMatchA = fileMatch.bind(null, { modifiedFiles, createdFiles, deletedFiles })
  const changedLines = (path: string) => getChangedLines(String(baseA), String(headA), repoDir, path)
  return { changedLines, modifiedFiles, createdFiles, deletedFiles, commits, linesOfCode, fileMatch: fileMatchA }
}
