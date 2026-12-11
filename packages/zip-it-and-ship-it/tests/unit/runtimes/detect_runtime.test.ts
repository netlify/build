import { mkdtemp, rm, writeFile } from 'fs/promises'
import { tmpdir } from 'os'
import { join } from 'path'

import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'

import { detectBinaryRuntime } from '../../../src/runtimes/detect_runtime.js'
import { FIXTURES_DIR } from '../../helpers/main.js'

const SHT_STRTAB = 3

// Makes an ELF64 little-endian x86-64 executable with the given sections. The
// section name table is the last section.
const createElf = (sections: { data: Buffer; name: string; type: number }[] = []) => {
  const all = [...sections, { name: '.shstrtab', type: SHT_STRTAB, data: Buffer.alloc(0) }]
  const nameOffsets: number[] = []
  let names = '\0'

  for (const { name } of all) {
    nameOffsets.push(names.length)
    names += `${name}\0`
  }

  all[all.length - 1].data = Buffer.from(names, 'latin1')

  const dataOffsets: number[] = []
  let dataEnd = 64

  for (const { data } of all) {
    dataOffsets.push(dataEnd)
    dataEnd += data.length
  }

  const buffer = Buffer.alloc(dataEnd + (all.length + 1) * 64)

  buffer.write('\x7fELF', 0, 'latin1')
  buffer[4] = 2
  buffer[5] = 1
  buffer.writeUInt16LE(62, 18)
  buffer.writeBigUInt64LE(BigInt(dataEnd), 40)
  buffer.writeUInt16LE(64, 58)
  buffer.writeUInt16LE(all.length + 1, 60)
  buffer.writeUInt16LE(all.length, 62)

  all.forEach(({ data, type }, index) => {
    const header = dataEnd + (index + 1) * 64

    data.copy(buffer, dataOffsets[index])
    buffer.writeUInt32LE(nameOffsets[index], header)
    buffer.writeUInt32LE(type, header + 4)
    buffer.writeBigUInt64LE(BigInt(dataOffsets[index]), header + 24)
    buffer.writeBigUInt64LE(BigInt(data.length), header + 32)
  })

  return buffer
}

const createStringTable = (...strings: string[]) => ({
  name: '.strtab',
  type: SHT_STRTAB,
  data: Buffer.from(`\0${strings.join('\0')}\0`, 'latin1'),
})

describe('detectBinaryRuntime', () => {
  let tmpDir: string
  let warn: ReturnType<typeof vi.spyOn>

  const detectBuffer = async (buffer: Buffer) => {
    const path = join(tmpDir, 'binary')

    await writeFile(path, buffer)

    return detectBinaryRuntime({ path })
  }

  beforeEach(async () => {
    tmpDir = await mkdtemp(join(tmpdir(), 'detect-runtime-'))
    warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
  })

  afterEach(async () => {
    vi.restoreAllMocks()
    await rm(tmpDir, { force: true, recursive: true })
  })

  // `tests/fixtures/binary-info/build.sh` builds the files in `binary-info`.
  describe('compiled binaries', () => {
    test.each([
      ['go-simple/test', 'go'],
      ['rust-simple/hello-world', 'rs'],
      ['binary-info/rust-stripped', undefined],
      ['binary-info/linux-amd64', undefined],
    ])('returns %s as %s', async (path, runtime) => {
      expect(await detectBinaryRuntime({ path: join(FIXTURES_DIR, path) })).toBe(runtime)
      expect(warn).not.toHaveBeenCalled()
    })

    test.each([
      'linux-arm64',
      'linux-x86',
      'linux-arm',
      'darwin-amd64',
      'darwin-arm64',
      'windows-amd64.exe',
      'windows-x86.exe',
      'windows-arm64.exe',
    ])('shows a warning for %s', async (name) => {
      const path = join(FIXTURES_DIR, 'binary-info', name)

      expect(await detectBinaryRuntime({ path })).toBeUndefined()
      expect(warn).toHaveBeenCalledOnce()
      expect(warn.mock.calls[0][0]).toContain(`Found incompatible prebuilt function binary in ${path}.`)
    })
  })

  describe('ELF', () => {
    test('returns `go` for a binary with a Go build ID section', async () => {
      const buffer = createElf([{ name: '.note.go.buildid', type: 7, data: Buffer.alloc(4) }])

      expect(await detectBuffer(buffer)).toBe('go')
    })

    test('returns `rs` for a binary with the Rust personality symbol', async () => {
      expect(await detectBuffer(createElf([createStringTable('main', 'rust_eh_personality')]))).toBe('rs')
    })

    test('returns `rs` for a Rust personality symbol that shares a longer string', async () => {
      expect(await detectBuffer(createElf([createStringTable('DW.ref.rust_eh_personality')]))).toBe('rs')
    })

    test('returns `undefined` for a string that only starts with the Rust personality symbol', async () => {
      expect(await detectBuffer(createElf([createStringTable('rust_eh_personality_v2')]))).toBeUndefined()
    })

    test('returns `undefined` for a section table that is out of bounds', async () => {
      const buffer = createElf()

      buffer.writeBigUInt64LE(BigInt(buffer.length), 40)

      expect(await detectBuffer(buffer)).toBeUndefined()
      expect(warn).not.toHaveBeenCalled()
    })

    test.each([
      ['ELF32', 4, 1],
      ['big-endian', 5, 2],
    ])('shows a warning for an %s binary', async (_, offset, value) => {
      const buffer = createElf()

      buffer[offset] = value

      expect(await detectBuffer(buffer)).toBeUndefined()
      expect(warn).toHaveBeenCalledOnce()
    })
  })

  describe('other files', () => {
    test.each([
      ['a text file', Buffer.from('Hello, world! This is not a binary.')],
      ['an empty file', Buffer.alloc(0)],
      ['a universal Mach-O binary', Buffer.from([0xca, 0xfe, 0xba, 0xbe, 0, 0, 0, 2])],
    ])('returns `undefined` without a warning for %s', async (_, buffer) => {
      expect(await detectBuffer(buffer)).toBeUndefined()
      expect(warn).not.toHaveBeenCalled()
    })

    test('returns `undefined` for a directory', async () => {
      expect(await detectBinaryRuntime({ path: tmpDir })).toBeUndefined()
    })
  })
})
