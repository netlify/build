import { parse, stringify } from 'smol-toml'

import type { RawConfig } from './types.js'
import { isPlainObj } from './utils/is_plain_obj.js'

// A TOML document is always a table. Going through JSON turns dates into strings, `nan` and `inf`
// into `null`, and gives objects the usual prototype.
export const parseToml = function (text: string): RawConfig {
  return JSON.parse(JSON.stringify(parse(text))) as RawConfig
}

export const serializeToml = function (value: unknown): string {
  return stringify(removeNullItems(value))
}

// TOML has no `null`. smol-toml drops `null` properties itself, but throws on `null` array items.
const removeNullItems = function (value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.filter((item) => item !== null && item !== undefined).map(removeNullItems)
  }
  return isPlainObj(value)
    ? Object.fromEntries(Object.entries(value).map(([key, child]) => [key, removeNullItems(child)]))
    : value
}
