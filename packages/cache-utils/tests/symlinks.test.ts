import { promises as fs } from 'fs'
import { platform } from 'process'

import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'

import { save, restore } from '../src/main.js'

import { createTmpDir, removeFiles } from './helpers/main.js'

// Creating symlinks requires elevated privileges on Windows
describe.skipIf(platform === 'win32')('symlinks', () => {
  let cacheDir: string
  let cwd: string

  beforeEach(async () => {
    cacheDir = await createTmpDir()
    cwd = await createTmpDir()
  })

  afterEach(async () => {
    vi.restoreAllMocks()
    await removeFiles([cacheDir, cwd])
  })

  test('Should keep relative symlinks to files relative', async () => {
    await fs.mkdir(`${cwd}/node_modules/.bin`, { recursive: true })
    await fs.writeFile(`${cwd}/node_modules/cli.js`, 'test')
    await fs.symlink('../cli.js', `${cwd}/node_modules/.bin/cli`)

    expect(await save('node_modules', { cacheDir, cwd })).toBe(true)
    expect(await fs.readlink(`${cacheDir}/cwd/node_modules/.bin/cli`)).toBe('../cli.js')

    await removeFiles(`${cwd}/node_modules`)
    expect(await restore('node_modules', { cacheDir, cwd })).toBe(true)
    expect(await fs.readlink(`${cwd}/node_modules/.bin/cli`)).toBe('../cli.js')
    expect(await fs.readFile(`${cwd}/node_modules/.bin/cli`, 'utf8')).toBe('test')
  })

  test('Should keep relative symlinks to directories relative', async () => {
    await fs.mkdir(`${cwd}/dir/target`, { recursive: true })
    await fs.writeFile(`${cwd}/dir/target/file`, 'test')
    await fs.symlink('target', `${cwd}/dir/link`)

    expect(await save('dir', { cacheDir, cwd })).toBe(true)
    await removeFiles(`${cwd}/dir`)
    expect(await restore('dir', { cacheDir, cwd })).toBe(true)
    expect(await fs.readlink(`${cwd}/dir/link`)).toBe('target')
    expect(await fs.readFile(`${cwd}/dir/link/file`, 'utf8')).toBe('test')
  })

  test('Should keep dangling symlinks', async () => {
    await fs.mkdir(`${cwd}/dir`)
    await fs.symlink('missing', `${cwd}/dir/link`)

    expect(await save('dir', { cacheDir, cwd })).toBe(true)
    await removeFiles(`${cwd}/dir`)
    expect(await restore('dir', { cacheDir, cwd })).toBe(true)
    expect(await fs.readlink(`${cwd}/dir/link`)).toBe('missing')
  })

  test('Should cache the contents of a path that is itself a symlink', async () => {
    await fs.mkdir(`${cwd}/target`)
    await fs.writeFile(`${cwd}/target/file`, 'test')
    await fs.symlink('target', `${cwd}/link`)

    expect(await save('link', { cacheDir, cwd })).toBe(true)
    await removeFiles([`${cwd}/link`, `${cwd}/target`])
    expect(await restore('link', { cacheDir, cwd })).toBe(true)
    expect(await fs.readFile(`${cwd}/link/file`, 'utf8')).toBe('test')
  })

  test('Should not cache a symlink to the current directory', async () => {
    await fs.writeFile(`${cwd}/file`, 'test')
    await fs.symlink('.', `${cwd}/link`)

    await expect(save('link', { cacheDir, cwd })).rejects.toThrow('Cannot cache')
    expect(await fs.readdir(cacheDir)).toEqual([])
  })

  test('Should not copy the target of a symlink stored in the cache when restoring', async () => {
    await fs.mkdir(`${cwd}/target`)
    await fs.writeFile(`${cwd}/target/file`, 'test')
    await fs.mkdir(`${cacheDir}/cwd`)
    await fs.symlink(`${cwd}/target`, `${cacheDir}/cwd/link`)

    expect(await restore('link', { cacheDir, cwd })).toBe(true)
    expect(await fs.readlink(`${cwd}/link`)).toBe(`${cwd}/target`)
  })

  test('Should cache a symlink whose target has a junk name', async () => {
    await fs.mkdir(`${cwd}/deps~`)
    await fs.writeFile(`${cwd}/deps~/file`, 'test')
    await fs.writeFile(`${cwd}/deps~/junk~`, 'test')
    await fs.symlink('deps~', `${cwd}/deps`)

    expect(await save('deps', { cacheDir, cwd })).toBe(true)
    await removeFiles(`${cwd}/deps`)
    expect(await restore('deps', { cacheDir, cwd })).toBe(true)
    expect(await fs.readdir(`${cwd}/deps`)).toEqual(['file'])
  })

  test.each([{ crossDevice: false }, { crossDevice: true }])(
    'Should move the contents of a symlinked path (cross-device: $crossDevice)',
    async ({ crossDevice }) => {
      if (crossDevice) {
        vi.spyOn(fs, 'rename').mockRejectedValue(Object.assign(new Error('cross-device'), { code: 'EXDEV' }))
      }

      await fs.mkdir(`${cwd}/target`)
      await fs.writeFile(`${cwd}/target/file`, 'test')
      await fs.symlink('file', `${cwd}/target/alias`)
      await fs.symlink('target', `${cwd}/link`)

      expect(await save('link', { cacheDir, cwd, move: true })).toBe(true)
      expect(await fs.readdir(cwd)).toEqual(['target'])
      expect(await fs.readFile(`${cwd}/target/file`, 'utf8')).toBe('test')

      expect(await restore('link', { cacheDir, cwd, move: true })).toBe(true)
      expect(await fs.readFile(`${cwd}/link/file`, 'utf8')).toBe('test')
      expect(await fs.readlink(`${cwd}/link/alias`)).toBe('file')
    },
  )
})
