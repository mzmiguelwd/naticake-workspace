import js from '@eslint/js';
import tseslint from 'typescript-eslint';

// Shared ESLint base. Each workspace extends it from its own eslint.config.js.
export default [
  // Never lint build output, coverage reports or generated code.
  { ignores: ['**/dist/**', '**/coverage/**', '**/src/generated/**'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    rules: {
      // Unused arguments are allowed when prefixed with an underscore (e.g. _req).
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    },
  },
];
