import { Buffer } from 'buffer'
import { mkdtemp, rm } from 'fs/promises'
import { tmpdir } from 'os'
import { join } from 'path'
import { platform, env } from 'process'
import { PassThrough } from 'stream'

// @ts-expect-error TypeScript is complaining about the values for the `module`
// and `moduleResolution` configuration properties, but changing those to more
// modern values causes other packages to fail. Leaving this for now, but we
// should have a proper fix for this.
import { ZipArchive } from '@archiver/archiver'
import nock from 'nock'
import semver from 'semver'
import { test, expect } from 'vitest'

import { DenoBridge, DENO_VERSION_RANGE } from './bridge.js'
import { getPlatformTarget } from './platform.js'

const getMockDenoBridge = async function (tmpDir: string, mockBinaryOutput: string) {
  const latestVersion = semver.minVersion(DENO_VERSION_RANGE)?.version ?? ''
  const data = new PassThrough()
  const archive = new ZipArchive({ zlib: { level: 9 } })

  archive.pipe(data)
  archive.append(Buffer.from(mockBinaryOutput.replace(/@@@latestVersion@@@/g, latestVersion)), {
    name: platform === 'win32' ? 'deno.exe' : 'deno',
  })
  await archive.finalize()

  const target = getPlatformTarget()

  nock('https://dl.deno.land').get('/release-latest.txt').reply(200, `v${latestVersion}`)
  nock('https://dl.deno.land')
    .get(`/release/v${latestVersion}/deno-${target}.zip`)
    .reply(200, () => data)

  return new DenoBridge({
    cacheDirectory: tmpDir,
    useGlobal: false,
  })
}

test('Does not inherit environment variables if `extendEnv` is false', async () => {
  const tmpDir = await mkdtemp(join(tmpdir(), 'edge-bundler-bridge-'))
  const deno = await getMockDenoBridge(
    tmpDir,
    `#!/usr/bin/env sh

    if [ "$1" = "test"  ]
    then
      env
    else
      echo "deno @@@latestVersion@@@"
    fi`,
  )

  // The environment sets some variables so let us see what they are and remove them from the result
  const referenceOutput = await deno.run(['test'], { env: {}, extendEnv: false })
  env.TADA = 'TUDU'
  const result = await deno.run(['test'], { env: { LULU: 'LALA' }, extendEnv: false })
  let output = result?.stdout ?? ''

  delete env.TADA

  referenceOutput?.stdout.split('\n').forEach((line) => {
    output = output.replace(line.trim(), '')
  })
  output = output.trim().replace(/\n+/g, '\n')

  expect(output).toBe('LULU=LALA')

  await rm(tmpDir, { force: true, recursive: true, maxRetries: 10 })
})

test('Does inherit environment variables if `extendEnv` is true', async () => {
  const tmpDir = await mkdtemp(join(tmpdir(), 'edge-bundler-bridge-'))
  const deno = await getMockDenoBridge(
    tmpDir,
    `#!/usr/bin/env sh

  if [ "$1" = "test"  ]
  then
    env
  else
    echo "deno @@@latestVersion@@@"
  fi`,
  )

  // The environment sets some variables so let us see what they are and remove them from the result
  const referenceOutput = await deno.run(['test'], { env: {}, extendEnv: true })
  env.TADA = 'TUDU'
  const result = await deno.run(['test'], { env: { LULU: 'LALA' }, extendEnv: true })
  let output = result?.stdout ?? ''

  delete env.TADA

  referenceOutput?.stdout.split('\n').forEach((line) => {
    output = output.replace(line.trim(), '')
  })
  // lets remove holes, split lines and sort lines by name, as different OSes might order them different
  const environmentVariables = output.trim().replace(/\n+/g, '\n').split('\n').sort()

  expect(environmentVariables).toEqual(['LULU=LALA', 'TADA=TUDU'])

  await rm(tmpDir, { force: true, recursive: true, maxRetries: 10 })
})

test('Does inherit environment variables if `extendEnv` is not set', async () => {
  const tmpDir = await mkdtemp(join(tmpdir(), 'edge-bundler-bridge-'))
  const deno = await getMockDenoBridge(
    tmpDir,
    `#!/usr/bin/env sh

    if [ "$1" = "test"  ]
    then
      env
    else
      echo "deno @@@latestVersion@@@"
    fi`,
  )

  // The environment sets some variables so let us see what they are and remove them from the result
  const referenceOutput = await deno.run(['test'], { env: {}, extendEnv: true })
  env.TADA = 'TUDU'
  const result = await deno.run(['test'], { env: { LULU: 'LALA' } })
  let output = result?.stdout ?? ''

  delete env.TADA

  referenceOutput?.stdout.split('\n').forEach((line) => {
    output = output.replace(line.trim(), '')
  })
  // lets remove holes, split lines and sort lines by name, as different OSes might order them different
  const environmentVariables = output.trim().replace(/\n+/g, '\n').split('\n').sort()

  expect(environmentVariables).toEqual(['LULU=LALA', 'TADA=TUDU'])

  await rm(tmpDir, { force: true, recursive: true, maxRetries: 10 })
})

test('Provides actionable error message when downloaded binary cannot be executed', async () => {
  const tmpDir = await mkdtemp(join(tmpdir(), 'edge-bundler-bridge-'))
  const latestVersion = semver.minVersion(DENO_VERSION_RANGE)?.version ?? ''
  const data = new PassThrough()
  const archive = new ZipArchive({ zlib: { level: 9 } })

  archive.pipe(data)
  // Create a binary that will fail to execute (invalid content)
  archive.append(Buffer.from('invalid binary content'), {
    name: platform === 'win32' ? 'deno.exe' : 'deno',
  })
  await archive.finalize()

  const target = getPlatformTarget()

  nock('https://dl.deno.land').get('/release-latest.txt').reply(200, `v${latestVersion}`)
  nock('https://dl.deno.land')
    .get(`/release/v${latestVersion}/deno-${target}.zip`)
    .reply(200, () => data)

  const deno = new DenoBridge({
    cacheDirectory: tmpDir,
    useGlobal: false,
  })

  try {
    await deno.getBinaryPath()
    expect.fail('Should have thrown an error')
  } catch (error) {
    expect(error).toBeInstanceOf(Error)
    const errorMessage = (error as Error).message

    expect(errorMessage).toContain('Failed to set up Deno for Edge Functions')
    expect(errorMessage).toMatch(/Error:/)
    expect(errorMessage).toMatch(/Downloaded to: .+deno(\.exe)?/)
    expect(errorMessage).toContain(tmpDir)
    expect(errorMessage).toMatch(/Platform: (darwin|linux|win32)\/(x64|arm64|ia32)/)
    expect(errorMessage).toContain('This may be caused by permissions, antivirus software, or platform incompatibility')
    expect(errorMessage).toContain('Try clearing the Deno cache directory and retrying')
    expect(errorMessage).toContain('https://ntl.fyi/install-deno')
  }

  await rm(tmpDir, { force: true, recursive: true, maxRetries: 10 })
})
