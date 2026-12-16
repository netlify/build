import { parse } from '@babel/parser'
import type { ImportDeclaration, Node } from '@babel/types'

import { safelyParseSource } from '../../parser/index.js'

interface Edit {
  end: number
  start: number
  text: string
}

interface Names {
  // The names the file exports with `export { name }` or `export default name`.
  exported: Set<string>

  // The names the file uses anywhere else, outside its imports.
  references: Set<string>
}

// The property that holds a name, not a reference to a binding, like `b` in
// `a.b` and in `{ b: 1 }`.
const NAME_KEYS: Partial<Record<Node['type'], string>> = {
  BreakStatement: 'label',
  ClassAccessorProperty: 'key',
  ClassMethod: 'key',
  ClassProperty: 'key',
  ContinueStatement: 'label',
  LabeledStatement: 'label',
  MemberExpression: 'property',
  ObjectMethod: 'key',
  ObjectProperty: 'key',
  OptionalMemberExpression: 'property',
}

const isNode = (value: unknown): value is Node =>
  typeof value === 'object' && value !== null && typeof (value as Node).type === 'string'

const getRange = (node: Node): [number, number] => [node.start ?? 0, node.end ?? 0]

// Replaces everything but the line breaks with spaces, so the code that follows
// keeps its position.
const blank = (text: string) => text.replace(/[^\r\n]/g, ' ')

// Pads `text` so it takes up as many lines as `original`, and as many
// characters when it's shorter.
const fit = (text: string, original: string) => {
  const lineBreaks = original.replace(/[^\r\n]/g, '')

  return text + ' '.repeat(Math.max(0, original.length - text.length - lineBreaks.length)) + lineBreaks
}

/**
 * Collects the names that the code under `node` uses.
 */
const collectNames = (node: Node, names: Names) => {
  if (node.type === 'Identifier') {
    names.references.add(node.name)

    return
  }

  // `export { a } from './file.ts'`
  if (
    node.type === 'ImportDeclaration' ||
    node.type === 'ExportAllDeclaration' ||
    (node.type === 'ExportNamedDeclaration' && node.source)
  ) {
    return
  }

  // `foo as bar`
  if (node.type === 'ExportSpecifier') {
    names.exported.add(node.local.name)

    return
  }

  // `export default foo`
  if (node.type === 'ExportDefaultDeclaration' && node.declaration.type === 'Identifier') {
    names.exported.add(node.declaration.name)

    return
  }

  const isComputed = 'computed' in node && node.computed === true
  const nameKey = isComputed ? undefined : NAME_KEYS[node.type]

  // very rough AST traversal
  for (const [key, value] of Object.entries(node)) {
    if (key === nameKey) {
      continue
    }

    for (const child of Array.isArray(value) ? value : [value]) {
      if (isNode(child)) {
        collectNames(child, names)
      }
    }
  }
}

/**
 * Parses already-stripped source into an AST
 */
const parseStrippedSource = (source: string) => {
  try {
    return parse(source, { allowUndeclaredExports: true, attachComment: false, sourceType: 'module' }).program
  } catch {
    return null
  }
}

/**
 * Computes the names a typescript file references
 */
const getTypeNames = (typeScriptSource: string) => {
  const names = new Set<string>()

  for (const statement of safelyParseSource(typeScriptSource)?.body ?? []) {
    const node = statement.type === 'ExportNamedDeclaration' && statement.declaration ? statement.declaration : statement

    if (node.type === 'TSInterfaceDeclaration' || node.type === 'TSTypeAliasDeclaration') {
      names.add(node.id.name)
    }

    if (node.type !== 'ImportDeclaration') {
      continue
    }

    for (const specifier of node.specifiers) {
      if (node.importKind === 'type' || (specifier.type === 'ImportSpecifier' && specifier.importKind === 'type')) {
        names.add(specifier.local.name)
      }
    }
  }

  return names
}

/**
 * Generates an import clause for a given set of specifiers
 */
const getImportClause = (source: string, specifiers: ImportDeclaration['specifiers']) => {
  const getText = (node: Node) => source.slice(...getRange(node))
  const named = specifiers.filter(({ type }) => type === 'ImportSpecifier').map(getText)
  const others = specifiers.filter(({ type }) => type !== 'ImportSpecifier').map(getText)

  return [...others, ...(named.length === 0 ? [] : [`{ ${named.join(', ')} }`])].join(', ')
}

/**
 * Removes the imports and exports that the TypeScript compiler removes, from a
 * file that already has its types stripped.
 */
export const stripTypeOnlyImportsExports = ({ source, typeScriptSource }: { source: string; typeScriptSource: string }) => {
  const typeExports = new Set<string>()
  const program = /\b(import|export)\b/.test(source) ? parseStrippedSource(source) : null

  // If the file has a syntax error, it ships as it is and Node.js reports the
  // error when it loads it.
  if (program === null) {
    return { source, typeExports }
  }

  const names: Names = { exported: new Set(), references: new Set() }

  for (const node of program.body) {
    collectNames(node, names)
  }

  const edits: Edit[] = []
  const imported = new Set<string>()

  for (const node of program.body) {
    if (node.type !== 'ImportDeclaration') {
      continue
    }

    const [start, end] = getRange(node)
    const head = source.slice(start, getRange(node.source)[0])

    // An import with no names, like `import './setup.ts'`, runs the file.
    if (node.specifiers.length === 0 && !head.includes('{')) {
      continue
    }

    const kept = node.specifiers.filter(
      ({ local }) => names.references.has(local.name) || names.exported.has(local.name),
    )

    for (const { local } of kept) {
      imported.add(local.name)
    }

    if (kept.length === 0) {
      edits.push({ end, start, text: blank(source.slice(start, end)) })
    } else if (kept.length !== node.specifiers.length) {
      edits.push({
        end: start + head.length,
        start,
        text: fit(`import ${getImportClause(source, kept)} from `, head),
      })
    }
  }

  // An exported name is a type when the TypeScript file declares it as one and
  // nothing in the stripped file has that name.
  const candidates = [...names.exported].filter((name) => !names.references.has(name) && !imported.has(name))
  const typeNames = candidates.length === 0 ? new Set<string>() : getTypeNames(typeScriptSource)
  const isType = (name: string) => candidates.includes(name) && typeNames.has(name)

  for (const node of program.body) {
    const [start, end] = getRange(node)

    if (node.type === 'ExportDefaultDeclaration' && node.declaration.type === 'Identifier') {
      if (isType(node.declaration.name)) {
        typeExports.add('default')
        edits.push({ end, start, text: blank(source.slice(start, end)) })
      }

      continue
    }

    if (node.type !== 'ExportNamedDeclaration' || node.source || node.declaration) {
      continue
    }

    const kept = node.specifiers.filter(
      (specifier) => !(specifier.type === 'ExportSpecifier' && isType(specifier.local.name)),
    )

    if (kept.length === node.specifiers.length) {
      continue
    }

    for (const specifier of node.specifiers) {
      if (!kept.includes(specifier)) {
        typeExports.add(specifier.exported.type === 'Identifier' ? specifier.exported.name : specifier.exported.value)
      }
    }

    // Like the TypeScript compiler, we leave an empty export behind, so the file
    // is still a module.
    const clause = kept.map((specifier) => source.slice(...getRange(specifier))).join(', ')

    edits.push({ end, start, text: fit(`export { ${clause} };`, source.slice(start, end)) })
  }

  let elided = ''
  let position = 0

  for (const { end, start, text } of edits.sort((a, b) => a.start - b.start)) {
    elided += source.slice(position, start) + text
    position = end
  }

  return { source: elided + source.slice(position), typeExports }
}
