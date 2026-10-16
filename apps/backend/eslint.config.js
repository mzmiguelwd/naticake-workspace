import base from '../../eslint.config.base.js';

export default [
  { ignores: ['dist/**', 'node_modules/**', 'src/generated/**', 'prisma/migrations/**'] },
  ...base,
];
