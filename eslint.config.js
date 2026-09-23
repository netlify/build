// @ts-check
import * as path from 'node:path'
import { fileURLToPath } from 'node:url'

import { includeIgnoreFile } from '@eslint/compat'
import eslint from '@eslint/js'
import vitest from '@vitest/eslint-plugin'
import * as importPlugin from 'eslint-plugin-import'
import node from 'eslint-plugin-n'
import tseslint from 'typescript-eslint'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

export default tseslint.config(
  // Global rules and configuration
  includeIgnoreFile(path.resolve(__dirname, '.gitignore')),
  {
    linterOptions: {
      reportUnusedDisableDirectives: true,
    },
  },

  // JavaScript-specific rules
  eslint.configs.recommended,

  // Typescript-specific rules
  tseslint.configs.strictTypeChecked,
  tseslint.configs.stylisticTypeChecked,
  {
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.base.json', './packages/*/tsconfig.json'],
        tsconfigRootDir: __dirname,
      },
    },
  },
  // The base tsconfig includes every file, so it would shadow a package's stricter tsconfig.
  {
    files: ['packages/build/tests/**/*.ts'],
    languageOptions: {
      parserOptions: {
        project: ['./packages/build/tests/tsconfig.json'],
      },
    },
  },
  {
    files: ['packages/build/src/**/*.ts'],
    languageOptions: {
      parserOptions: {
        project: ['./packages/build/tsconfig.strict.json'],
      },
    },
  },

  {
    files: ['**/*.?(c|m)js?(x)'],
    ...tseslint.configs.disableTypeChecked,
  },
  node.configs['flat/recommended'],

  // Import rules

  importPlugin.flatConfigs?.recommended,
  {
    files: ['**/*.{js,mjs,cjs}'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
    },
    rules: {
      'import/extensions': ['error', 'ignorePackages'], // This requires for esm modules .js file extensions on relative paths
      'import/no-absolute-path': ['error'],
      'import/no-cycle': ['error', { ignoreExternal: true }],
      'import/no-duplicates': ['error', { considerQueryString: true }],
      'import/no-mutable-exports': ['error'],
      'import/no-self-import': ['error'],
      'import/no-useless-path-segments': ['error'],
      'import/order': [
        'error',
        {
          'newlines-between': 'always',
          alphabetize: {
            order: 'asc',
            caseInsensitive: true,
          },
        },
      ],
    },
  },

  // TODO(jg): remove once eslint-plugin-n can handle
  // (or be configured to handle) package exports
  {
    files: ['packages/build/tests/**/*.ts'],
    rules: {
      'n/no-missing-import': 'off',
      // Not a declared dependency: `@netlify/testing` depends on `@netlify/build`.
      'n/no-extraneous-import': ['error', { allowModules: ['@netlify/testing'] }],
    },
  },

  // Project-specific rules
  {
    ignores: [
      'packages/**/dist',
      'packages/**/lib',
      'packages/edge-bundler/deno/**',
      'packages/edge-bundler/vendor/**',
    ],
  },
  {
    files: ['**/*.?(c|m)ts?(x)'],
    rules: {
      // Ignore underscore-prefixed unused variables (mirrors tsc behavior)
      '@typescript-eslint/no-unused-vars': [
        'error',
        {
          args: 'all',
          argsIgnorePattern: '^_',
          caughtErrors: 'all',
          caughtErrorsIgnorePattern: '^_',
          destructuredArrayIgnorePattern: '^_',
          ignoreRestSiblings: true,
          varsIgnorePattern: '^_',
        },
      ],

      // Empty functions and blocks are useful (e.g `noop() {}`, `catch {}`) but can mask unintentionally omitted
      // implementation. We should add explanatory comments like `// intentionally empty` and `// ignore error` in these
      // scenarios to communicate intent.
      'no-empty': 'off',
      '@typescript-eslint/no-empty-function': 'off',

      // `@typescript-eslint/non-nullable-type-assertion-style` prohibits type assertions
      // and pushes people to use the non-null assertion operator. Except that is also not
      // allowed, giving us no option to mark something as non-nullable. Disabling the
      // latter to make this possible.
      '@typescript-eslint/no-non-null-assertion': 'off',
    },
  },

  // Tests
  {
    ignores: ['packages/**/fixtures', 'packages/**/fixtures-esm'],
  },
  {
    files: ['**/*.test.?(c|m)[jt]s?(x)'],
    plugins: { vitest },
    rules: {
      ...vitest.configs.recommended.rules,

      'vitest/no-disabled-tests': ['error'],
      'vitest/no-focused-tests': ['error'],
      'vitest/no-commented-out-tests': ['error'],
    },
  },

  {
    rules: {
      // Projects are currently making use of both `interface` and `type`
      '@typescript-eslint/consistent-type-definitions': 'off',

      // The Fetch API was technically marked stable in node 21
      'n/no-unsupported-features/node-builtins': [
        'error',
        {
          ignores: ['FormData', 'Headers', 'ReadableStream', 'Response', 'Request', 'fetch'],
        },
      ],

      // Silencing false positives
      'import/no-unresolved': ['off'],
    },
  },
  {
    files: ['packages/config/src/log/theme.js'],
    rules: {
      // util.styleText exists in 22.12.0 and works fine, it was only
      // marked stable in 22.13.0
      'n/no-unsupported-features/node-builtins': ['error', { ignores: ['util.styleText'] }],
    },
  },
  {
    // Not `bin` entries themselves (each package's bin.js imports them), but they keep their shebangs
    files: ['**/bin.{js,ts}', 'packages/config/src/bin/main.{js,ts}'],
    rules: {
      'n/hashbang': 'off',
    },
  },
  {
    // Allow circular testing package dependency in config
    files: ['packages/config/tests/**/*.test.js'],
    rules: {
      'n/no-extraneous-import': 'off',
    },
  },
)
