import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';

import { defineConfig, globalIgnores } from 'eslint/config';
import base from '../../eslint.config.base.js';

// Frontend ESLint config: shared base + React rules.
// No type-aware linting on purpose: the base only uses non-type-checked rules,
// and tsconfig.json here is a "solution" file that includes no sources.
export default defineConfig([
  globalIgnores(['dist', 'coverage']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [base, reactHooks.configs.flat.recommended, reactRefresh.configs.vite],
    languageOptions: {
      globals: globals.browser,
    },
  },
]);
