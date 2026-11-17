import base from '../../eslint.config.base.js';

// Backend ESLint config: shared base + backend-specific rules.
// No type-aware linting on purpose, so no parserOptions.project is needed.
export default [
  // Applied migrations are generated SQL, never lint them.
  { ignores: ['prisma/migrations/**'] },
  ...base,
  {
    // Architecture rule: only *.repository.ts files (and shared/db) may touch Prisma.
    // Services and controllers must go through a repository.
    files: ['src/**/*.ts'],
    rules: {
      '@typescript-eslint/no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@prisma/*', '**/generated/**', '**/shared/db/prisma.js'],
              message: 'Only *.repository.ts files may import Prisma. Call a repository instead.',
              allowTypeImports: true,
            },
          ],
        },
      ],
      'no-restricted-properties': [
        'error',
        {
          property: '$queryRaw',
          message: 'Raw SQL is only allowed in src/shared/db/raw.',
        },
        {
          property: '$executeRaw',
          message: 'Raw SQL is only allowed in src/shared/db/raw.',
        },
        {
          property: '$queryRawUnsafe',
          message: 'Raw SQL is only allowed in src/shared/db/raw.',
        },
        {
          property: '$executeRawUnsafe',
          message: 'Raw SQL is only allowed in src/shared/db/raw.',
        },
      ],
    },
  },
  {
    // Allowed to import Prisma: repositories, shared/db and the composition root (server.ts),
    // which owns the process lifecycle (connect/disconnect on shutdown).
    files: ['src/**/*.repository.ts', 'src/shared/db/**/*.ts', 'src/server.ts'],
    rules: { '@typescript-eslint/no-restricted-imports': 'off' },
  },
  {
    files: ['src/shared/db/raw/**/*.ts'],
    rules: { 'no-restricted-properties': 'off' },
  },
  {
    // RF-HT11-1: Order.status changes only through the state machine, whose single writer
    // is orders.repository.ts. The cancellation of payments and the history live there too.
    files: ['src/**/*.ts'],
    ignores: ['src/modules/orders/orders.repository.ts', 'src/**/__tests__/**'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector:
            "CallExpression[callee.object.property.name='order'][callee.property.name=/^(update|updateMany|upsert)$/]",
          message:
            'Order.status is written only by orders.repository.ts (RF-HT11-1). Use transitionOrder.',
        },
      ],
    },
  },
];
