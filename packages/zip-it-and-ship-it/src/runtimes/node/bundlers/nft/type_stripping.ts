import module from 'module'
import { extname, sep } from 'path'

import { init, parse } from 'es-module-lexer'

import { FunctionBundlingUserError } from '../../../../utils/error.js'
import { tsExtensions } from '../../utils/module_format.js'

import { checkRelativeImports, checkTypeImports, checkUnresolvedImports } from './import_checks.js'
import {
  getErrorInfo,
  getNamedPath,
  getTypeScriptPath,
  JS_EXTENSIONS,
  type LocalFile,
  RELATIVE_SPECIFIER,
  replaceExtension,
  type ResolvedImport,
  type ResolvedImports,
  TS_EXTENSIONS,
} from './local_files.js'
import { stripTypeOnlyImportsExports } from './import_export_stripping.js'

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
    throw new FunctionBundlingUserError(
      `TypeScript support in Netlify Server needs Node.js 22.13.0 or later, but this build runs Node.js ${process.versions.node}. Upgrade Node.js and try again.`,
      getErrorInfo(name),
    )
  }

  try {
    return withoutStripWarning(() => stripTypeScriptTypes(source, { mode: 'strip' }))
  } catch (error) {
    const userError = new Error(`Could not strip the types from ${path}. ${(error as Error).message.trim()}`)

    throw FunctionBundlingUserError.addCustomErrorInfo(userError, getErrorInfo(name))
  }
}

/**
 * Reads a file for NFT when we ship the server without bundling it. We return
 * two things.
 *
 * - `tracedSource` is the code NFT parses to find the file's imports. For a
 *   TypeScript file, it's the code with the types stripped.
 * - `local` is only set for the server's own files, outside `node_modules`,
 *   that are TypeScript or use `import` and `export`. It holds what we need to
 *   check the imports, rename the files and rewrite the imports.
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

  // The TypeScript compiler drops the imports and exports of types, even the
  // ones without the `type` keyword. Stripping keeps those, so we drop them.
  const { source: tracedSource, typeExports } = isTypeScript
    ? stripTypeOnlyImportsExports({ source: stripTypes({ name, path, source }), typeScriptSource: source })
    : { source, typeExports: new Set<string>() }

  await init

  let parsed: ReturnType<typeof parse>

  try {
    parsed = parse(tracedSource)
  } catch {
    // The file ships as it is, so Node.js reports the syntax error when it
    // loads it.
    return { tracedSource }
  }

  const [allImports, exports] = parsed
  const imports = allImports.filter(({ n: specifier }) => specifier !== undefined && RELATIVE_SPECIFIER.test(specifier))
  const staticImports = allImports.filter(({ d: dynamicStart, n: specifier }) => dynamicStart === -1 && specifier)

  await checkRelativeImports({ imports, name, path })

  return {
    local: {
      imports,
      source: tracedSource,
      staticImports,
      typeExports,
      typeScriptSource: isTypeScript ? source : undefined,
      valueExports: new Set(exports.map(({ n: exportName }) => exportName)),
    },
    tracedSource,
  }
}

/**
 * Returns whether we can rename each TypeScript file to a JavaScript file. We
 * can only if every import of the file will use the new name. Either the
 * import already uses it, like `require('./file.js')` for `./file.ts`, or we
 * can rewrite it. A file that some code loads with `require('./file.ts')`, by a
 * package name or through a symlink keeps its name.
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
        const jsExtension = JS_EXTENSIONS[extname(path)]

        if (jsExtension === undefined || !localFiles.has(path)) {
          continue
        }

        // `es-module-lexer` only finds imports, so anything else NFT followed is a
        // `require`, even one that goes through `createRequire`.
        const namedPath = getNamedPath(parent, specifier, { isRequire: !rewritable.has(specifier) })
        const namesNewPath = namedPath === replaceExtension(path, jsExtension)
        const canRewrite = !isRequire && rewritable.has(specifier) && namedPath === path

        renamable.set(path, (namesNewPath || canRewrite) && (renamable.get(path) ?? true))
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
  path,
}: {
  aliases: Map<string, string>
  file: LocalFile
  imports?: Map<string, ResolvedImport>
  path: string
}) => {
  let source = ''
  let position = 0

  for (const { d: dynamicStart, e: end, n: specifier, s: start } of file.imports) {
    const paths = specifier === undefined ? undefined : imports.get(specifier)?.paths

    if (specifier === undefined || paths?.length !== 1) {
      continue
    }

    const [importedPath] = paths
    const namedPath = getNamedPath(path, specifier)

    // We leave an import alone when it points to the file some other way, like
    // through a symlink, because the name in the import doesn't change.
    if (namedPath !== importedPath && getTypeScriptPath(namedPath ?? '') !== importedPath) {
      continue
    }

    const extension = extname(specifier)
    const shippedExtension = extname(aliases.get(importedPath) ?? importedPath)

    if (extension === shippedExtension || !isScriptExtension(extension) || !isScriptExtension(shippedExtension)) {
      continue
    }

    // The range of a dynamic import includes the quotes around the specifier.
    const isDynamic = dynamicStart > -1
    const specifierStart = isDynamic ? start + 1 : start
    const specifierEnd = isDynamic ? end - 1 : end

    // We edit the specifier as it's written in the file, so escaped characters stay escaped.
    const writtenSpecifier = file.source.slice(specifierStart, specifierEnd)

    if (!writtenSpecifier.endsWith(extension)) {
      continue
    }

    source +=
      file.source.slice(position, specifierStart) + writtenSpecifier.slice(0, -extension.length) + shippedExtension
    position = specifierEnd
  }

  return source + file.source.slice(position)
}

/**
 * Returns the aliases that turn TypeScript files into JavaScript files in the
 * archive, and the sources that replace the files we strip or rewrite. It fails
 * the build first if an import would fail when Node.js loads the server.
 */
export const getStrippedFiles = ({
  includedPaths,
  localFiles,
  mainFile,
  name,
  resolvedImports,
  tracedPaths,
  unresolvedImports,
}: {
  includedPaths: string[]
  localFiles: Map<string, LocalFile>
  mainFile: string
  name: string
  resolvedImports: ResolvedImports
  tracedPaths: string[]
  unresolvedImports: Map<string, Set<string>>
}) => {
  checkUnresolvedImports({ localFiles, name, resolvedImports, unresolvedImports })
  checkTypeImports({ localFiles, name, resolvedImports })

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

    const source = rewriteImports({ aliases, file, imports: resolvedImports.get(path), path })

    // A TypeScript file ships without its types even when it keeps its name.
    if (source !== file.source || tsExtensions.has(extname(path))) {
      rewrites.set(path, source)
    }
  }

  return { aliases, mainFile: aliases.get(mainFile) ?? mainFile, rewrites }
}
