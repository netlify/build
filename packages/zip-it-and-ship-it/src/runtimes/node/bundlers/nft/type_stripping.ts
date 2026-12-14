import module from 'module'
import { extname, sep } from 'path'
import { fileURLToPath, pathToFileURL } from 'url'

import { init, parse } from 'es-module-lexer'

import { FunctionBundlingUserError } from '../../../../utils/error.js'
import { isFile } from '../../../../utils/fs.js'
import { RUNTIME } from '../../../runtime.js'
import { tsExtensions } from '../../utils/module_format.js'
import { NODE_BUNDLER } from '../types.js'

type Import = ReturnType<typeof parse>[0][number]

// The JavaScript extension each TypeScript extension becomes.
const JS_EXTENSIONS: Partial<Record<string, string>> = { '.ts': '.js', '.mts': '.mjs', '.cts': '.cjs' }

// The TypeScript extension that an import ending in each JavaScript extension
// can point to, as TypeScript allows.
const TS_EXTENSIONS: Partial<Record<string, string>> = { '.js': '.ts', '.mjs': '.mts', '.cjs': '.cts' }

// Matches `.`, `..`, and specifiers starting with `./` or `../`.
const RELATIVE_SPECIFIER = /^\.\.?(\/|$)/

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

const getErrorInfo = (name: string) => ({
  functionName: name,
  runtime: RUNTIME.JAVASCRIPT,
  bundler: NODE_BUNDLER.NFT,
})

// Replaces the extension of a path or import, so `./lib/file.ts` becomes
// `./lib/file.js`. We cut the string ourselves because, on Windows,
// `path.format` would turn the slashes into backslashes.
const replaceExtension = (path: string, extension: string) => path.slice(0, -extname(path).length) + extension

/**
 * Returns the TypeScript file that an import ending in a JavaScript extension
 * can point to, like `./file.ts` for `./file.js`.
 */
const getTypeScriptPath = (path: string) => {
  const extension = TS_EXTENSIONS[extname(path)]

  return extension === undefined ? undefined : replaceExtension(path, extension)
}

/**
 * Resolves an import with `resolve`. When a relative import ends in a
 * JavaScript extension and no such file exists, we resolve it to the
 * TypeScript file of the same name, like `./file.ts` for `./file.js`.
 */
export const resolveWithTypeScript = async <T>(resolve: (specifier: string) => Promise<T>, specifier: string) => {
  try {
    return await resolve(specifier)
  } catch (error) {
    const typeScriptSpecifier = RELATIVE_SPECIFIER.test(specifier) ? getTypeScriptPath(specifier) : undefined

    if (typeScriptSpecifier === undefined) {
      throw error
    }

    try {
      return await resolve(typeScriptSpecifier)
    } catch {
      throw error
    }
  }
}

/**
 * Calls `fn` without the warning Node.js prints the first time a process uses
 * `module.stripTypeScriptTypes`.
 */
const withoutStripWarning = <T>(fn: () => T): T => {
  // We keep the original function, not a bound copy, so we can put it back as it was.
  // eslint-disable-next-line @typescript-eslint/unbound-method
  const { emitWarning } = process

  process.emitWarning = ((warning: string | Error, ...args: unknown[]) => {
    if (String(warning).includes('stripTypeScriptTypes')) {
      return
    }

    Reflect.apply(emitWarning, process, [warning, ...args])
  }) as typeof process.emitWarning

  try {
    return fn()
  } finally {
    process.emitWarning = emitWarning
  }
}

/**
 * Replaces the types in a TypeScript file with whitespace, using the same
 * stripper Node.js runs. Syntax that Node.js can't strip, like `enum`, fails the
 * build.
 */
const stripTypes = ({ name, path, source }: { name: string; path: string; source: string }) => {
  // Available from Node.js 22.13.0.
  // eslint-disable-next-line n/no-unsupported-features/node-builtins
  const { stripTypeScriptTypes } = module as Partial<typeof module>

  if (stripTypeScriptTypes === undefined) {
    throw new Error(`Stripping the types from ${path} needs Node.js 22.13.0 or later.`)
  }

  try {
    return withoutStripWarning(() => stripTypeScriptTypes(source, { mode: 'strip' }))
  } catch (error) {
    const userError = new Error(`Could not strip the types from ${path}. ${(error as Error).message.trim()}`)

    throw FunctionBundlingUserError.addCustomErrorInfo(userError, getErrorInfo(name))
  }
}

/**
 * Fails the build when a static import names a relative path that isn't a
 * file, since Node.js would fail to load it.
 */
const checkRelativeImports = async ({ imports, name, path }: { imports: Import[]; name: string; path: string }) => {
  const parentURL = pathToFileURL(path)

  for (const { d: dynamicStart, n: specifier } of imports) {
    // A failed dynamic import is an error the code can handle, so we only check
    // static imports and exports.
    if (dynamicStart !== -1 || specifier === undefined) {
      continue
    }

    // We look for the exact path. Node.js doesn't add a file extension or look
    // for an index file, even though NFT does.
    const importedPath = fileURLToPath(new URL(specifier, parentURL))

    // We make one exception, which TypeScript makes too. An import of
    // `./file.js` can point to `./file.ts`.
    const typeScriptPath = getTypeScriptPath(importedPath)

    if ((await isFile(importedPath)) || (typeScriptPath !== undefined && (await isFile(typeScriptPath)))) {
      continue
    }

    throw new FunctionBundlingUserError(
      `Cannot find '${specifier}', imported from ${path}. Relative imports need the full path of the file, including its extension.`,
      getErrorInfo(name),
    )
  }
}

/**
 * Reads a file for NFT when we ship the server without bundling it. We return
 * two things.
 *
 * - `tracedSource` is the code NFT parses to find the file's imports. For a
 *   TypeScript file, it's the code with the types stripped.
 * - `local` is only set for the server's own files, outside `node_modules`,
 *   that have types or relative imports. It holds the stripped code and the
 *   imports, which we use later to rename the files and rewrite the imports.
 *
 * It also fails the build if a relative import points to a missing file.
 */
export const readSource = async ({
  name,
  path,
  source,
}: {
  name: string
  path: string
  source: string
}): Promise<{ local?: LocalFile; tracedSource: string }> => {
  const extension = extname(path)
  const isTypeScript = tsExtensions.has(extension)

  // Node.js doesn't strip the types from files in `node_modules`, so those ship
  // as they are. NFT can only parse JavaScript, so we give it the stripped
  // source when there is one.
  if (path.split(sep).includes('node_modules')) {
    if (!isTypeScript) {
      return { tracedSource: source }
    }

    try {
      return { tracedSource: stripTypes({ name, path, source }) }
    } catch {
      return { tracedSource: source }
    }
  }

  if (!isTypeScript && (TS_EXTENSIONS[extension] === undefined || !/\b(import|export)\b/.test(source))) {
    return { tracedSource: source }
  }

  const tracedSource = isTypeScript ? stripTypes({ name, path, source }) : source

  await init

  let parsed: ReturnType<typeof parse>

  try {
    parsed = parse(tracedSource)
  } catch {
    // The file ships as it is, so Node.js reports the syntax error when it
    // loads it.
    return { tracedSource }
  }

  const imports = parsed[0].filter(({ n: specifier }) => specifier !== undefined && RELATIVE_SPECIFIER.test(specifier))

  await checkRelativeImports({ imports, name, path })

  if (!isTypeScript && imports.length === 0) {
    return { tracedSource }
  }

  return { local: { imports, source: tracedSource }, tracedSource }
}

/**
 * Returns whether we can rename each TypeScript file to a JavaScript file. We
 * can only if we can rewrite every import of the file, so a file that some code
 * loads with `require` or by a package name keeps its name.
 */
const getRenamableFiles = ({
  localFiles,
  mainFile,
  resolvedImports,
}: {
  localFiles: Map<string, LocalFile>
  mainFile: string
  resolvedImports: ResolvedImports
}) => {
  // Our entry point imports the main file, and we write that import ourselves.
  const renamable = new Map<string, boolean>([[mainFile, true]])

  for (const [parent, imports] of resolvedImports) {
    const rewritable = new Set(localFiles.get(parent)?.imports.map(({ n }) => n))

    for (const [specifier, { isRequire, paths }] of imports) {
      for (const path of paths) {
        if (tsExtensions.has(extname(path)) && localFiles.has(path)) {
          const canRewrite = !isRequire && rewritable.has(specifier)

          renamable.set(path, canRewrite && (renamable.get(path) ?? true))
        }
      }
    }
  }

  return renamable
}

const isScriptExtension = (extension: string) =>
  JS_EXTENSIONS[extension] !== undefined || TS_EXTENSIONS[extension] !== undefined

/**
 * Changes the extension in each relative import so it matches the name the
 * imported file has in the archive. Most TypeScript files ship renamed, so
 * `import './file.ts'` becomes `import './file.js'`.
 *
 * Some files keep their `.ts` name, like one that's also loaded with
 * `require`. TypeScript lets an import of that file say `./file.js`, but
 * Node.js won't find it, so that import becomes `import './file.ts'`.
 */
const rewriteImports = ({
  aliases,
  file,
  imports = new Map(),
}: {
  aliases: Map<string, string>
  file: LocalFile
  imports?: Map<string, ResolvedImport>
}) => {
  let source = ''
  let position = 0

  for (const { d: dynamicStart, e: end, n: specifier, s: start } of file.imports) {
    const paths = specifier === undefined ? undefined : imports.get(specifier)?.paths

    if (specifier === undefined || paths?.length !== 1) {
      continue
    }

    const [importedPath] = paths

    const extension = extname(specifier)
    const shippedExtension = extname(aliases.get(importedPath) ?? importedPath)

    if (extension === shippedExtension || !isScriptExtension(extension) || !isScriptExtension(shippedExtension)) {
      continue
    }

    // The range of a dynamic import includes the quotes around the specifier.
    const isDynamic = dynamicStart > -1
    const specifierStart = isDynamic ? start + 1 : start
    const specifierEnd = isDynamic ? end - 1 : end

    source += file.source.slice(position, specifierStart) + replaceExtension(specifier, shippedExtension)
    position = specifierEnd
  }

  return source + file.source.slice(position)
}

/**
 * Returns the aliases that turn TypeScript files into JavaScript files in the
 * archive, and the sources that replace the files we strip or rewrite.
 */
export const getStrippedFiles = ({
  includedPaths,
  localFiles,
  mainFile,
  name,
  resolvedImports,
  tracedPaths,
}: {
  includedPaths: string[]
  localFiles: Map<string, LocalFile>
  mainFile: string
  name: string
  resolvedImports: ResolvedImports
  tracedPaths: string[]
}) => {
  const archived = new Set([...tracedPaths, ...includedPaths])
  const renamable = getRenamableFiles({ localFiles, mainFile, resolvedImports })
  const aliases = new Map<string, string>()
  const rewrites = new Map<string, string>()

  for (const path of tracedPaths) {
    const jsExtension = JS_EXTENSIONS[extname(path)]

    if (jsExtension === undefined || !localFiles.has(path) || renamable.get(path) !== true) {
      continue
    }

    const jsPath = replaceExtension(path, jsExtension)

    if (archived.has(jsPath)) {
      throw new FunctionBundlingUserError(
        `Cannot strip the types from ${path}, because ${jsPath} is also included.`,
        getErrorInfo(name),
      )
    }

    aliases.set(path, jsPath)
  }

  for (const path of tracedPaths) {
    const file = localFiles.get(path)

    if (file === undefined) {
      continue
    }

    const source = rewriteImports({ aliases, file, imports: resolvedImports.get(path) })

    // A TypeScript file ships without its types even when it keeps its name.
    if (source !== file.source || tsExtensions.has(extname(path))) {
      rewrites.set(path, source)
    }
  }

  return { aliases, mainFile: aliases.get(mainFile) ?? mainFile, rewrites }
}
