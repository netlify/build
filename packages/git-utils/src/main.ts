import { cwd as getCwd } from 'process'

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
  const headA = getHead(cwd, head)
  const baseA = getBase(base, headA, cwd)
  const { modifiedFiles, createdFiles, deletedFiles } = getDiffFiles(baseA, headA, cwd)
  const commits = getCommits(baseA, headA, cwd)
  const linesOfCode = getLinesOfCode(baseA, headA, cwd)
  const fileMatchA = fileMatch.bind(null, { modifiedFiles, createdFiles, deletedFiles })
  const repoDir = cwd ?? getCwd()
  const changedLines = (path: string) => getChangedLines(String(baseA), String(headA), repoDir, path)
  return { changedLines, modifiedFiles, createdFiles, deletedFiles, commits, linesOfCode, fileMatch: fileMatchA }
}
