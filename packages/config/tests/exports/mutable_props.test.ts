import { DEV_EVENTS, EVENTS, applyMutations } from '@netlify/config'
import { expect, test } from 'vitest'

// Every mutable property, by the last event during which it may change. `*` is any key.
const MUTABLE_PROPS = {
  onPreBuild: ['build.command'],
  onBuild: [
    'build.functions',
    'functions.*',
    'functions.*.*',
    'server',
    'server.excludedPath',
    'server.generator',
    'server.includedFiles',
    'server.path',
    'server.region',
    'server.scale',
    'server.scale.max',
    'server.scale.min',
    'server.size',
  ],
  onPostBuild: [
    'build.edge_functions',
    'build.environment',
    'build.environment.*',
    'build.processing',
    'build.processing.css',
    'build.processing.css.bundle',
    'build.processing.css.minify',
    'build.processing.html',
    'build.processing.html.pretty_urls',
    'build.processing.images',
    'build.processing.images.compress',
    'build.processing.js',
    'build.processing.js.bundle',
    'build.processing.js.minify',
    'build.processing.skip_processing',
    'build.publish',
    'build.services',
    'build.services.*',
    'edge_functions',
    'headers',
    'images',
    'images.remote_images',
    'redirects',
    'spa_fallback',
  ],
  onPreDev: ['dev', 'dev.processing', 'dev.processing.html', 'dev.processing.html.injections'],
}

const mutate = (keys: (string | number)[], event: string) => () => {
  applyMutations({}, [{ keys, value: 'value', event }])
}

test.each(
  Object.entries(MUTABLE_PROPS).flatMap(([lastEvent, propNames]) => propNames.map((propName) => [propName, lastEvent])),
)('%s can be mutated until %s', (propName, lastEvent) => {
  const keys = propName.split('.').map((key) => (key === '*' ? 'name' : key))
  const lastIndex = EVENTS.indexOf(lastEvent)

  for (const event of EVENTS.slice(0, lastIndex + 1)) {
    expect(mutate(keys, event)).not.toThrow()
  }
  for (const event of EVENTS.slice(lastIndex + 1)) {
    expect(mutate(keys, event)).toThrow(`"netlifyConfig.${propName}" cannot be modified after "${lastEvent}".`)
  }
  // Dev events never cut a mutation off.
  for (const event of DEV_EVENTS) {
    expect(mutate(keys, event)).not.toThrow()
  }
})

// Next to or under mutable properties, but not mutable themselves.
const READ_ONLY_PROPS = [
  ['build', ['build']],
  ['build.base', ['build', 'base']],
  ['build.ignore', ['build', 'ignore']],
  ['build.processing.css.unknown', ['build', 'processing', 'css', 'unknown']],
  ['context', ['context']],
  ['functions', ['functions']],
  ['functionsDirectory', ['functionsDirectory']],
  ['plugins', ['plugins']],
  ['redirects.*.from', ['redirects', 0, 'from']],
  ['server.unknown', ['server', 'unknown']],
] as const

test.each(READ_ONLY_PROPS)('%s is read-only', (propName, keys) => {
  expect(mutate([...keys], 'onPreBuild')).toThrow(`"netlifyConfig.${propName}" is read-only.`)
})
