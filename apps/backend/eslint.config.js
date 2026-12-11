import simpleImportSort from 'eslint-plugin-simple-import-sort';

import base from '../../eslint.config.base.js';
import naticake from './eslint-rules/module-boundaries.js';

// Backend ESLint config: shared base + backend-specific architecture rules.

const PRISMA_IMPORT_PATTERN = {
  group: ['@prisma/*', '**/generated/**', '**/shared/db/prisma.js'],
  message: 'Only *.repository.ts files may import Prisma. Call a repository instead.',
  allowTypeImports: true,
};

const CONFIG_IMPORT_PATTERN = {
  group: ['**/config/index.js'],
  message: 'Business layers receive configuration as parameters. Only composition roots read env.',
};

const RAW_SQL_MESSAGE =
  'Raw SQL is only allowed in src/shared/db/raw (shared helpers) and *.queries.ts files of a module.';
const RAW_SQL_RESTRICTIONS = [
  '$queryRaw',
  '$executeRaw',
  '$queryRawUnsafe',
  '$executeRawUnsafe',
].map((property) => ({ property, message: RAW_SQL_MESSAGE }));

const PROCESS_ENV_RESTRICTION = {
  object: 'process',
  property: 'env',
  message: 'Read configuration through src/config. Only src/config may touch process.env.',
};

export default [
  ...base,
  {
    plugins: { 'simple-import-sort': simpleImportSort },
    rules: {
      'simple-import-sort/imports': 'error',
      'simple-import-sort/exports': 'error',
    },
  },
  {
    // Modules depend on each other only through their index.ts (tests may reach inside).
    files: ['src/modules/**/*.ts'],
    ignores: ['src/**/__tests__/**'],
    plugins: { naticake },
    rules: { 'naticake/module-boundaries': 'error' },
  },
  {
    files: ['src/**/*.ts'],
    rules: {
      '@typescript-eslint/no-restricted-imports': ['error', { patterns: [PRISMA_IMPORT_PATTERN] }],
      'no-restricted-properties': ['error', ...RAW_SQL_RESTRICTIONS, PROCESS_ENV_RESTRICTION],
    },
  },
  {
    // Business layers must not read configuration or touch Prisma.
    files: ['src/**/*.service.ts', 'src/**/*.controller.ts'],
    rules: {
      '@typescript-eslint/no-restricted-imports': [
        'error',
        { patterns: [PRISMA_IMPORT_PATTERN, CONFIG_IMPORT_PATTERN] },
      ],
    },
  },
  {
    // Repositories may import Prisma, but must not read configuration.
    files: ['src/**/*.repository.ts'],
    rules: {
      '@typescript-eslint/no-restricted-imports': ['error', { patterns: [CONFIG_IMPORT_PATTERN] }],
    },
  },
  {
    // Allowed to import Prisma and config: shared/db and the composition root (server.ts),
    // which owns the process lifecycle (connect/disconnect on shutdown).
    files: ['src/shared/db/**/*.ts', 'src/server.ts'],
    rules: { '@typescript-eslint/no-restricted-imports': 'off' },
  },
  {
    // Raw SQL is allowed here, but reading process.env still is not. Helpers several modules use
    // live in shared/db/raw; SQL only one module needs stays in that module's *.queries.ts.
    files: ['src/shared/db/raw/**/*.ts', 'src/modules/**/*.queries.ts'],
    rules: { 'no-restricted-properties': ['error', PROCESS_ENV_RESTRICTION] },
  },
  {
    // The only place that reads process.env.
    files: ['src/config/**/*.ts'],
    rules: { 'no-restricted-properties': ['error', ...RAW_SQL_RESTRICTIONS] },
  },
  {
    // Order rows are written only by the orders module's repositories. Order.status changes
    // only through the state machine, whose single writer is order-transitions.repository.ts;
    // the editing and payments repositories write other fields and never status.
    files: ['src/**/*.ts'],
    ignores: [
      'src/modules/orders/transitions/order-transitions.repository.ts',
      'src/modules/orders/editing/order-editing.repository.ts',
      'src/modules/orders/payments/order-payments.repository.ts',
      'src/**/__tests__/**',
    ],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector:
            "CallExpression[callee.object.property.name='order'][callee.property.name=/^(update|updateMany|upsert)$/]",
          message:
            'Orders are written only by the orders repositories. Use transitionOrder to change status.',
        },
      ],
    },
  },
  {
    // Rules that need type information. They only cover the files tsconfig.json includes.
    files: ['src/**/*.ts', 'prisma/**/*.ts'],
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    rules: {
      '@typescript-eslint/no-floating-promises': 'error',
      '@typescript-eslint/no-misused-promises': 'error',
      '@typescript-eslint/switch-exhaustiveness-check': 'error',
    },
  },
];
