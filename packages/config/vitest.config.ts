import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    restoreMocks: true,
    unstubEnvs: true,
    setupFiles: ['tests/setup.ts'],
    environment: 'node',
    testTimeout: 100_000,
    include: ['tests/**/*.test.{js,ts}'],
    exclude: ['**/fixtures/**', '**/node_modules/**'],
    coverage: {
      provider: 'v8',
      include: ['lib/**'],
      reporter: ['text', 'lcov'],
    },
  },
})
