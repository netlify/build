import { extname } from 'path'

import type { parse } from 'es-module-lexer'

import { RUNTIME } from '../../../runtime.js'
import { NODE_BUNDLER } from '../types.js'

export type Import = ReturnType<typeof parse>[0][number]

export interface LocalFile {
  // The static imports and the dynamic imports of a fixed path that point to a
  // relative path. These are the imports we can rewrite.
  imports: Import[]

  // The file's source, without its types if it's a TypeScript file.
  source: string
}

export interface ResolvedImport {
  // Whether the import is a `require` call.
  isRequire: boolean

  // The files the import resolves to. A relative import resolves to one file. A
  // package import, like `#helper`, can resolve to several.
  paths: string[]
}

// The files that each file imports, by their specifiers.
export type ResolvedImports = Map<string, Map<string, ResolvedImport>>

// The JavaScript extension each TypeScript extension becomes.
export const JS_EXTENSIONS: Partial<Record<string, string>> = { '.ts': '.js', '.mts': '.mjs', '.cts': '.cjs' }

// The TypeScript extension that an import ending in each JavaScript extension
// can point to, as TypeScript allows.
export const TS_EXTENSIONS: Partial<Record<string, string>> = { '.js': '.ts', '.mjs': '.mts', '.cjs': '.cts' }

// Matches `.`, `..`, and specifiers starting with `./` or `../`.
export const RELATIVE_SPECIFIER = /^\.\.?(\/|$)/

export const getErrorInfo = (name: string) => ({
  functionName: name,
  runtime: RUNTIME.JAVASCRIPT,
  bundler: NODE_BUNDLER.NFT,
})

// Replaces the extension of a path or import, so `./lib/file.ts` becomes
// `./lib/file.js`. We cut the string ourselves because, on Windows,
// `path.format` would turn the slashes into backslashes.
export const replaceExtension = (path: string, extension: string) => path.slice(0, -extname(path).length) + extension

/**
 * Returns the TypeScript file that an import ending in a JavaScript extension
 * can point to, like `./file.ts` for `./file.js`.
 */
export const getTypeScriptPath = (path: string) => {
  const extension = TS_EXTENSIONS[extname(path)]

  return extension === undefined ? undefined : replaceExtension(path, extension)
}
