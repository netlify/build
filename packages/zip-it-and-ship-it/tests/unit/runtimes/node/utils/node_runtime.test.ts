import { describe, expect, test } from 'vitest'

import { getNodeRuntime, getNodeRuntimeForV2 } from '../../../../../src/runtimes/node/utils/node_runtime.js'

describe('getNodeRuntime', () => {
  test.each([
    ['nodejs18.x', 'nodejs18.x'],
    ['nodejs20.x', 'nodejs20.x'],
    ['nodejs22.x', 'nodejs22.x'],
    ['nodejs24.x', 'nodejs24.x'],
    ['nodejs26.x', 'nodejs26.x'],
    ['18.x', 'nodejs18.x'],
    ['v20.x', 'nodejs20.x'],
    ['18.0.0', 'nodejs18.x'],
    ['v20.2.0', 'nodejs20.x'],
    ['22.1', 'nodejs22.x'],
    ['v26.1.0', 'nodejs26.x'],
    ['25.x', undefined],
    ['14.x', undefined],
    ['v16.x', undefined],
    ['nodejs14.x', undefined],
    ['nodejs16.x', undefined],
    [':shrug:', undefined],
  ])('handles `%s`', (input, expected) => {
    expect(getNodeRuntime(input)).toBe(expected)
  })
})

describe('getNodeRuntimeForV2', () => {
  test.each([
    ['nodejs12.x', 'nodejs24.x'],
    ['nodejs14.x', 'nodejs24.x'],
    ['nodejs16.x', 'nodejs24.x'],
    ['nodejs18.x', 'nodejs18.x'],
    ['nodejs20.x', 'nodejs20.x'],
    ['nodejs22.x', 'nodejs22.x'],
    ['nodejs24.x', 'nodejs24.x'],
    ['nodejs26.x', 'nodejs26.x'],
    ['14.x', 'nodejs24.x'],
    ['v16.x', 'nodejs24.x'],
    ['18.0.0', 'nodejs18.x'],
    ['20.0.0', 'nodejs20.x'],
    ['26.0.0', 'nodejs26.x'],
    ['25.0.0', undefined],
    ['v14.2.0', 'nodejs24.x'],
    ['14.1', 'nodejs24.x'],
    [':shrug:', 'nodejs24.x'],
    ['99.0.0', undefined],
  ])('handles `%s`', (input, expected) => {
    expect(getNodeRuntimeForV2(input)).toBe(expected)
  })
})
