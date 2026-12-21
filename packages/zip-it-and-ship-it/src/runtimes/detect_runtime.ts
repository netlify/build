import { readFile } from 'fs/promises'

import { RuntimeName, RUNTIME } from './runtime.js'

const ELF_MAGIC = 0x7f_45_4c_46
const PE_MAGIC = 0x4d_5a
const MACH_O_MAGICS = new Set([0xfe_ed_fa_ce, 0xfe_ed_fa_cf, 0xce_fa_ed_fe, 0xcf_fa_ed_fe])

// ELF header fields
const EI_CLASS_OFFSET = 4
const EI_DATA_OFFSET = 5
const E_MACHINE_OFFSET = 0x12
const ELF_CLASS_64 = 2
const ELF_DATA_LITTLE_ENDIAN = 1
const EM_X86_64 = 62

// ELF64 header fields
const E_SHOFF_OFFSET = 0x28
const E_SHENTSIZE_OFFSET = 0x3a
const E_SHNUM_OFFSET = 0x3c
const E_SHSTRNDX_OFFSET = 0x3e

// ELF64 section header fields
const SH_TYPE_OFFSET = 0x04
const SH_OFFSET_OFFSET = 0x18
const SH_SIZE_OFFSET = 0x20
const SHT_STRTAB = 3

// Entries in ELF string tables are null-terminated. We can't match on a leading
// null byte because linkers merge strings with a common suffix, e.g. the
// `rust_eh_personality` symbol may point into `DW.ref.rust_eh_personality`.
const GO_SECTION = '.note.go.buildid\0'
const RUST_PERSONALITY = 'rust_eh_personality\0'

const isBinary = (buffer: Buffer) => {
  const magic = buffer.readUInt32BE(0)

  return magic === ELF_MAGIC || MACH_O_MAGICS.has(magic) || buffer.readUInt16BE(0) === PE_MAGIC
}

const isLinuxAmd64 = (buffer: Buffer) =>
  buffer.readUInt32BE(0) === ELF_MAGIC &&
  buffer[EI_CLASS_OFFSET] === ELF_CLASS_64 &&
  buffer[EI_DATA_OFFSET] === ELF_DATA_LITTLE_ENDIAN &&
  buffer.readUInt16LE(E_MACHINE_OFFSET) === EM_X86_64

const warnIncompatibleBinary = function (path: string) {
  if (!global.ZISI_CLI) {
    console.warn(`
Found incompatible prebuilt function binary in ${path}.
The binary needs to be built for Linux/Amd64.`)
  }
}

const getSection = (buffer: Buffer, index: number) => {
  const sectionHeadersOffset = Number(buffer.readBigUInt64LE(E_SHOFF_OFFSET))
  const header = sectionHeadersOffset + index * buffer.readUInt16LE(E_SHENTSIZE_OFFSET)
  const offset = Number(buffer.readBigUInt64LE(header + SH_OFFSET_OFFSET))
  const size = Number(buffer.readBigUInt64LE(header + SH_SIZE_OFFSET))

  return {
    type: buffer.readUInt32LE(header + SH_TYPE_OFFSET),
    data: buffer.subarray(offset, offset + size),
  }
}

// Go binaries have a `.note.go.buildid` section, so we look for its name in
// the section names table.
const isGoBinary = (buffer: Buffer) =>
  getSection(buffer, buffer.readUInt16LE(E_SHSTRNDX_OFFSET)).data.includes(GO_SECTION)

// Rust binaries have a `rust_eh_personality` symbol, so we look for its name
// in the string tables.
const isRustBinary = (buffer: Buffer) => {
  const sectionCount = buffer.readUInt16LE(E_SHNUM_OFFSET)

  for (let index = 0; index < sectionCount; index++) {
    const section = getSection(buffer, index)

    if (section.type === SHT_STRTAB && section.data.includes(RUST_PERSONALITY)) {
      return true
    }
  }

  return false
}

// Try to guess the runtime by inspecting the binary file.
export const detectBinaryRuntime = async function ({ path }: { path: string }): Promise<RuntimeName | undefined> {
  try {
    const buffer = await readFile(path)

    if (!isBinary(buffer)) {
      return
    }

    if (!isLinuxAmd64(buffer)) {
      warnIncompatibleBinary(path)
      return
    }

    if (isGoBinary(buffer)) {
      return RUNTIME.GO
    }

    if (isRustBinary(buffer)) {
      return RUNTIME.RUST
    }
  } catch {
    // Possible errors are: truncated or malformed binaries, path is directory
  }
}
