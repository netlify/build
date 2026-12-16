import { dirname, extname, resolve } from 'path'
import { fileURLToPath, pathToFileURL } from 'url'

import type { parse } from 'es-module-lexer'

import { RUNTIME } from '../../../runtime.js'
import { NODE_BUNDLER } from '../types.js'

export type Import = ReturnType<typeof parse>[0][number]

export interface LocalFile {
  // The static imports and the dynamic imports of a fixed path that point to a
  // relative path. These are the imports we can rewrite.
  imports: Import[]

  // The file's source. A TypeScript file has no types here, and none of the
  // imports and exports that the TypeScript compiler would drop.
  source: string

  // The file's static imports and exports, relative or not.
  staticImports: Import[]

  // The names of the exports we dropped because they export a type, like
  // `Greeting` for `interface Greeting {}` and `export { Greeting }`.
  typeExports: Set<string>

  // The file's original source, if it's a TypeScript file.
  typeScriptSource?: string

  // The names the file exports as values, as `es-module-lexer` reports them.
  valueExports: Set<string>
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

/**
 * Returns the absolute path of a relative import, like `/server/lib.ts` for
 * `./lib.ts` in `/server/index.ts`. Node.js reads an import as a URL, so it can
 * have escapes like `%20`, but it reads a `require` path as it is.
 */
export const getNamedPath = (parent: string, specifier: string, { isRequire = false } = {}) => {
  if (!RELATIVE_SPECIFIER.test(specifier)) {
    return
  }

  return isRequire ? resolve(dirname(parent), specifier) : fileURLToPath(new URL(specifier, pathToFileURL(parent)))
}
