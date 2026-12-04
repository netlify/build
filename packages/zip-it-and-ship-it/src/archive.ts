import { Buffer } from 'buffer'
import { createWriteStream, Stats, readlinkSync } from 'fs'
import { Writable } from 'stream'

import type { Archiver, ZipEntryData } from 'archiver'
import { TarArchive, ZipArchive } from 'archiver'

import { ObjectValues } from './types/utils.js'

export const ARCHIVE_FORMAT = {
  NONE: 'none',
  TAR: 'tar',
  ZIP: 'zip',
} as const

export type ArchiveFormat = ObjectValues<typeof ARCHIVE_FORMAT>

// Start zipping files
export const startZip = function (destPath: string): { archive: Archiver; output: Writable } {
  const output = createWriteStream(destPath)
  const archive = new ZipArchive()

  archive.pipe(output)

  return { archive, output }
}

// Add new file to zip
export const addZipFile = function (archive: Archiver, file: string, name: string, stat: Stats): void {
  if (stat.isSymbolicLink()) {
    const linkContent = readlinkSync(file)

    // Ensure sha256 stability regardless of mtime (symlink() does not accept a date)
    archive.append(Buffer.alloc(0), {
      name,
      type: 'symlink',
      linkname: linkContent,
      mode: stat.mode,
      date: new Date(0),
    } as unknown as ZipEntryData)
  } else {
    archive.file(file, {
      name,
      mode: stat.mode,
      // Ensure sha256 stability regardless of mtime
      date: new Date(0),
      stats: stat,
    })
  }
}

// Add new file content to zip
export const addZipContent = function (archive: Archiver, content: Buffer | string, name: string): void {
  archive.append(content, { name, date: new Date(0) })
}

// End zipping files
export const endZip = async function (archive: Archiver, output: Writable): Promise<void> {
  const result = new Promise<void>((resolve, reject) => {
    output.on('error', (error) => {
      reject(error)
    })
    output.on('finish', () => {
      resolve()
    })
  })

  await archive.finalize()

  return result
}

export const startTar = function (destPath: string): { archive: Archiver; output: Writable } {
  const output = createWriteStream(destPath)
  const archive = new TarArchive({ gzip: true })

  archive.pipe(output)

  return { archive, output }
}
