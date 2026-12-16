import type { Identifier, Node, Statement, StringLiteral } from '@babel/types'

import { FunctionBundlingUserError } from '../../../../utils/error.js'
import { isFile } from '../../../../utils/fs.js'
import { safelyParseSource } from '../../parser/index.js'

import {
  getErrorInfo,
  getNamedPath,
  getTypeScriptPath,
  type Import,
  type LocalFile,
  RELATIVE_SPECIFIER,
  type ResolvedImports,
} from './local_files.js'

/**
 * Fails the build when a static import names a relative path that isn't a
 * file.
 */
export const checkRelativeImports = async ({
  imports,
  name,
  path,
}: {
  imports: Import[]
  name: string
  path: string
}) => {
  for (const { d: dynamicStart, n: specifier } of imports) {
    // A failed dynamic import is an error the code can handle, so we only check
    // static imports and exports.
    if (dynamicStart !== -1 || specifier === undefined) {
      continue
    }

    // We look for the exact path. Node.js doesn't add a file extension or look
    // for an index file, even though NFT does.
    const importedPath = getNamedPath(path, specifier)

    if (importedPath === undefined) {
      continue
    }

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
 * Fails the build when a static import from one of the server's files can't be
 * resolved. The most likely cause is a path alias from `tsconfig.json`, which
 * Node.js doesn't read.
 */
export const checkUnresolvedImports = ({
  localFiles,
  name,
  resolvedImports,
  unresolvedImports,
}: {
  localFiles: Map<string, LocalFile>
  name: string
  resolvedImports: ResolvedImports
  unresolvedImports: Map<string, Set<string>>
}) => {
  for (const [path, specifiers] of unresolvedImports) {
    const staticSpecifiers = new Set(localFiles.get(path)?.staticImports.map(({ n: specifier }) => specifier))

    for (const specifier of specifiers) {
      // If we can't resolve `pkg/file.js`, NFT tries `pkg/file.ts` next. We only
      // fail the build if that fails too.
      const typeScriptSpecifier = getTypeScriptPath(specifier)
      const isResolved = typeScriptSpecifier !== undefined && resolvedImports.get(path)?.has(typeScriptSpecifier)

      if (staticSpecifiers.has(specifier) && !RELATIVE_SPECIFIER.test(specifier) && !isResolved) {
        throw new FunctionBundlingUserError(
          `Cannot find package '${specifier}', imported from ${path}. If it's a path alias from tsconfig.json, Node.js won't read it. You can use subpath imports in package.json instead, which start with \`#\`.`,
          getErrorInfo(name),
        )
      }
    }
  }
}

// Returns the text of a name in an import or export, which can be a string, like
// `'a-b'` in `import { 'a-b' as c }`.
const getName = (node: Identifier | StringLiteral) => (node.type === 'Identifier' ? node.name : node.value)

/**
 * Returns the names a static import or re-export takes from another file, like
 * `default` and `b` for `import a, { b as c } from './file.ts'`. We parse the
 * statement with Babel, because `es-module-lexer` doesn't give us the names.
 */
const getImportedNames = (statement: string) => {
  const node = safelyParseSource(statement)?.body.at(0)

  if (node?.type === 'ImportDeclaration') {
    return node.specifiers.flatMap((specifier) => {
      if (specifier.type === 'ImportDefaultSpecifier') {
        return ['default']
      }

      return specifier.type === 'ImportSpecifier' ? [getName(specifier.imported)] : []
    })
  }

  if (node?.type === 'ExportNamedDeclaration') {
    return node.specifiers.flatMap((specifier) =>
      specifier.type === 'ExportSpecifier' ? [getName(specifier.local)] : [],
    )
  }

  return []
}

// Returns the names a declaration binds, like `a` and `b` in
// `const { a, b: [b] } = value`.
const getBoundNames = (node: Node | null | undefined): string[] => {
  if (node?.type === 'Identifier') {
    return [node.name]
  }

  if (node?.type === 'ObjectPattern') {
    return node.properties.flatMap((property) =>
      getBoundNames(property.type === 'RestElement' ? property.argument : property.value),
    )
  }

  if (node?.type === 'ArrayPattern') {
    return node.elements.flatMap((element) => getBoundNames(element))
  }

  if (node?.type === 'AssignmentPattern') {
    return getBoundNames(node.left)
  }

  if (node?.type === 'RestElement') {
    return getBoundNames(node.argument)
  }

  return []
}

interface Exports {
  // Whether the file has an `export * from` statement, which exports names we
  // can't see.
  hasStarExport: boolean

  // The names the file exports only as types.
  types: Set<string>

  // The names the file exports as values.
  values: Set<string>
}

// Adds the names that one top-level statement exports to `exports`, as types or
// values.
const addExports = (exports: Exports, node: Statement) => {
  const add = (exportName: string, isType: boolean) => (isType ? exports.types : exports.values).add(exportName)

  if (node.type === 'ExportAllDeclaration') {
    exports.hasStarExport ||= node.exportKind !== 'type'

    return
  }

  if (node.type === 'ExportDefaultDeclaration') {
    // Babel's types leave it out, but `export default interface` gives us a
    // `TSInterfaceDeclaration`.
    add('default', (node.declaration as Node).type === 'TSInterfaceDeclaration')

    return
  }

  if (node.type !== 'ExportNamedDeclaration') {
    return
  }

  for (const specifier of node.specifiers) {
    const isType =
      node.exportKind === 'type' || (specifier.type === 'ExportSpecifier' && specifier.exportKind === 'type')

    add(getName(specifier.exported), isType)
  }

  const { declaration } = node

  if (declaration === null || declaration === undefined) {
    return
  }

  const isType = node.exportKind === 'type' || ('declare' in declaration && declaration.declare === true)
  const names =
    declaration.type === 'VariableDeclaration'
      ? declaration.declarations.flatMap(({ id }) => getBoundNames(id))
      : getBoundNames('id' in declaration ? declaration.id : undefined)

  for (const exportName of names) {
    add(exportName, isType)
  }
}

/**
 * Parses a TypeScript file with Babel and returns the names it exports, with the
 * types and the values in separate sets.
 */
const getExports = (source: string) => {
  const program = safelyParseSource(source)

  if (program === null) {
    return
  }

  const exports: Exports = { hasStarExport: false, types: new Set(), values: new Set() }

  for (const node of program.body) {
    addExports(exports, node)
  }

  return exports
}

/**
 * Fails the build when a file re-exports a type without the `type` keyword,
 * like `export { Greeting } from './types.ts'` for an interface.
 *
 * We start with the exports that `es-module-lexer` found. It's fast, but it can
 * leave out names the file does export, like `b` in `export const a = 1, b = 2`.
 * So when an imported name isn't in that list, it may still be a value. Only
 * then do we parse the file with Babel, which is slower but finds every export
 * and knows whether it's a type or a value.
 */
export const checkTypeImports = ({
  localFiles,
  name,
  resolvedImports,
}: {
  localFiles: Map<string, LocalFile>
  name: string
  resolvedImports: ResolvedImports
}) => {
  const parsedExports = new Map<string, Exports | undefined>()

  for (const [path, file] of localFiles) {
    for (const { n: specifier, se: statementEnd, ss: statementStart } of file.staticImports) {
      if (specifier === undefined) {
        continue
      }

      const importedPaths = resolvedImports.get(path)?.get(specifier)?.paths
      const targetPath = importedPaths?.length === 1 ? importedPaths[0] : undefined
      const target = targetPath === undefined ? undefined : localFiles.get(targetPath)

      // Only a TypeScript file can export types.
      if (targetPath === undefined || target?.typeScriptSource === undefined) {
        continue
      }

      const statement = file.source.slice(statementStart, statementEnd)

      for (const importedName of getImportedNames(statement)) {
        if (target.valueExports.has(importedName)) {
          continue
        }

        // The file exported the name with `export { name }`, and we dropped that
        // export because the name is a type.
        if (!target.typeExports.has(importedName)) {
          if (!parsedExports.has(targetPath)) {
            parsedExports.set(targetPath, getExports(target.typeScriptSource))
          }

          const exports = parsedExports.get(targetPath)

          if (
            exports === undefined ||
            exports.hasStarExport ||
            exports.values.has(importedName) ||
            !exports.types.has(importedName)
          ) {
            continue
          }
        }

        const keyword = statement.startsWith('export') ? 'export' : 'import'
        const message =
          importedName === 'default'
            ? `The default export of '${specifier}' is a type, so ${path} must ${keyword} it with the \`type\` keyword.`
            : `'${importedName}' is a type exported by '${specifier}', so ${path} must ${keyword} it with the \`type\` keyword, like \`${keyword} { type ${importedName} }\`.`

        throw new FunctionBundlingUserError(message, getErrorInfo(name))
      }
    }
  }
}
