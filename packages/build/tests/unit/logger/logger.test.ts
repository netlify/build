import { closeSync, openSync, promises as fs } from 'fs'

import { getTempName, normalizeOutput } from '@netlify/testing'
import { expect, test } from 'vitest'

import { type BufferedLogs, getSystemLogger } from '../../../lib/log/logger.js'

test('System logger writes to file descriptor', async () => {
  const path = getTempName()
  const fd = openSync(path, 'w+')
  const mockProcess: BufferedLogs = {
    stdout: [],
    stderr: [],
  }
  const systemLog = getSystemLogger(mockProcess, false, fd)
  const error = new Error('Something went wrong')

  systemLog('Hello world', { object: true, problem: false }, error)

  const output = normalizeOutput(await fs.readFile(path, 'utf8'))

  expect(normalizeOutput(output)).toMatchSnapshot()
  expect(mockProcess.stdout).toHaveLength(0)

  closeSync(fd)
  await fs.rm(path)
})

test('System logger does not write to file descriptor when `debug: true`', async () => {
  const path = getTempName()
  const fd = openSync(path, 'w+')
  const mockProcess: BufferedLogs = {
    stdout: [],
    stderr: [],
  }
  const systemLog = getSystemLogger(mockProcess, true, fd)
  const error = new Error('Something went wrong')

  systemLog('Hello world', { object: true, problem: false }, error)

  const output = normalizeOutput(mockProcess.stdout[0])

  expect(mockProcess.stdout).toHaveLength(1)
  expect(normalizeOutput(output)).toMatchSnapshot()
  expect(await fs.readFile(path, 'utf8')).toBe('')

  closeSync(fd)
  await fs.rm(path)
})
