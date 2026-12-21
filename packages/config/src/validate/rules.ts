import * as z from 'zod'

import {
  EDGE_FUNCTION_USER_PROPERTIES,
  type EarlyStage,
  edgeFunctionExample,
  getMeta,
  normalizedConfig,
  type PathSegment,
  type PropertyRule,
  serverExample,
  unknownPropertiesMessage,
  unwrapOptional,
} from '../schema.js'
import type { RawConfig, SourceEntry } from '../types.js'
import { isPlainObj } from '../utils/is_plain_obj.js'

import { type Rule, validate } from './engine.js'

// The rules of each validation stage of SPEC §10.1, in the order of SPEC §10.3. Most come from the properties' schemas.

const isArrayOfObjects = (value: unknown): boolean => Array.isArray(value) && value.every(isPlainObj)

// Children of objects and arrays are checked by their own rules.
const getTypeCheck = (schema: z.ZodType): ((value: unknown) => boolean) => {
  if (schema instanceof z.ZodObject || schema instanceof z.ZodRecord) {
    return isPlainObj
  }

  if (schema instanceof z.ZodArray && unwrapOptional(schema.element as z.ZodType) instanceof z.ZodObject) {
    return isArrayOfObjects
  }

  return (value) => schema.safeParse(value).success
}

const toRule = (schema: z.ZodType, property: string, rule: PropertyRule): Rule => {
  const meta = getMeta(schema)
  return {
    property,
    check: rule.check ?? getTypeCheck(schema),
    message: rule.message,
    example: rule.example,
    ...(meta?.propertyName !== undefined && { propertyName: meta.propertyName }),
    ...(meta?.formatInvalid !== undefined && { formatInvalid: meta.formatInvalid }),
  }
}

/** A rule that runs once a property of the object is checked, rather than before the object's properties. */
interface DeferredRule {
  schema: z.ZodType
  property: string
  rule: PropertyRule
}

/**
 * Rules of a property and its children, depth-first, with a property's own rules first. A deferred rule of an object
 * names one of its properties; one of another property names a sibling, so it's added to `siblingRules`.
 */
const getRules = function (
  optionalSchema: z.ZodType,
  property: string,
  stage: EarlyStage | undefined,
  siblingRules: DeferredRule[],
): Rule[] {
  const schema = unwrapOptional(optionalSchema)
  const rules = (getMeta(schema)?.rules ?? []).filter((rule) => rule.stage === stage)
  const deferred = rules.filter((rule) => rule.after !== undefined).map((rule) => ({ schema, property, rule }))
  if (!(schema instanceof z.ZodObject)) {
    siblingRules.push(...deferred)
  }

  return [
    ...rules.filter((rule) => rule.after === undefined).map((rule) => toRule(schema, property, rule)),
    ...getChildRules(schema, property, stage, schema instanceof z.ZodObject ? deferred : []),
  ]
}

const getChildRules = function (
  schema: z.ZodType,
  property: string,
  stage: EarlyStage | undefined,
  deferred: DeferredRule[],
): Rule[] {
  const prefix = property === '' ? '' : `${property}.`

  if (schema instanceof z.ZodRecord) {
    return getRules(schema.valueType as z.ZodType, `${prefix}*`, stage, [])
  }

  if (schema instanceof z.ZodArray) {
    return getRules(schema.element as z.ZodType, `${prefix}*`, stage, [])
  }

  if (!(schema instanceof z.ZodObject)) {
    return []
  }

  return Object.entries(schema.shape as Record<string, z.ZodType>).flatMap(([key, child]) => [
    ...getRules(child, `${prefix}${key}`, stage, deferred),
    ...deferred
      .filter(({ rule }) => rule.after === key)
      .map(({ schema: ruleSchema, property: ruleProperty, rule }) => toRule(ruleSchema, ruleProperty, rule)),
  ])
}

const getStageRules = (stage: EarlyStage | undefined): Rule[] => getRules(normalizedConfig, '', stage, [])

// Earlier stages check a few properties, in an order of their own.
const getEarlyRules = (stage: EarlyStage, properties: readonly string[]): Rule[] => {
  const rules = getStageRules(stage)
  return properties.flatMap((property) => rules.filter((rule) => rule.property === property))
}

const BEFORE_CASE_NORMALIZATION_RULES = getEarlyRules('beforeCaseNormalization', ['build'])

const SOURCE_RULES = getEarlyRules('source', ['build.command', 'plugins'])

const FRAMEWORKS_ONLY_MESSAGE = 'can only be set by a framework, through the Frameworks API.'

const CONFIG_FILE_RULES: readonly Rule[] = [
  // Entries that aren't objects are reported once sources are merged.
  {
    property: 'edge_functions.*',
    check: (value) =>
      !isPlainObj(value) ||
      Object.keys(value).every((key) => (EDGE_FUNCTION_USER_PROPERTIES as readonly string[]).includes(key)),
    message: unknownPropertiesMessage(EDGE_FUNCTION_USER_PROPERTIES),
    example: edgeFunctionExample,
  },
  { property: 'server.generator', check: () => false, message: FRAMEWORKS_ONLY_MESSAGE, example: serverExample },
  // An object is a function named `generator`.
  {
    property: 'functions.generator',
    check: isPlainObj,
    message: FRAMEWORKS_ONLY_MESSAGE,
    example: () => ({ functions: { memory: '2gb' } }),
  },
  {
    property: 'functions.*.generator',
    check: () => false,
    message: FRAMEWORKS_ONLY_MESSAGE,
    example: (path: PathSegment[]) => ({ functions: { [String(path[1])]: { memory: '2gb' } } }),
  },
]

const CONTEXT_RULES: readonly Rule[] = [
  {
    property: 'context',
    check: isPlainObj,
    message: 'must be a plain object.',
    example: () => ({ context: { production: { publish: 'dist' } } }),
  },
  {
    property: 'context.*',
    check: isPlainObj,
    message: 'must be a plain object.',
    example: (path) => ({ context: { [String(path.at(-1))]: { publish: 'dist' } } }),
  },
]

// `build.command` and `plugins` are not checked again: every source and context entry was, and
// merging keeps them valid.
const MERGED_RULES = getEarlyRules('merged', [
  'functions',
  'edge_functions',
  'database',
  'database.migrations',
  'server',
])

const NORMALIZED_RULES = getStageRules(undefined)

/** Stage PC: before case normalization. */
export const checkBeforeCaseNormalization = function (config: RawConfig): void {
  validate(config, BEFORE_CASE_NORMALIZATION_RULES)
}

/** Stage PM: before merging. */
export const checkSource = function (config: RawConfig): SourceEntry {
  validate(config, SOURCE_RULES)
  // The rules checked `build.command` and `plugins`, and case normalization made `build` an object.
  return config as SourceEntry
}

/** Stage CF: properties users may not set in `netlify.toml`. */
export const checkConfigFile = function (config: RawConfig): void {
  validate(config, CONFIG_FILE_RULES)
}

/** Stage PX. */
export const checkContexts = function (config: SourceEntry): Record<string, RawConfig> | undefined {
  validate(config, CONTEXT_RULES)
  // The rules checked that `context` and its entries are plain objects.
  return config.context as Record<string, RawConfig> | undefined
}

/** Stage PN: the merged configuration, before normalization. */
export const checkMerged = function (config: SourceEntry): void {
  validate(config, MERGED_RULES)
}

/** Stage N: after normalization. */
export const checkNormalized = function (config: RawConfig): void {
  validate(config, NORMALIZED_RULES)
}
