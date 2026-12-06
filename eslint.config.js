import js from '@eslint/js';
import globals from 'globals';

export default [
  {
    ...js.configs.recommended,
    files: ['*.js', 'test/**/*.js'],
    languageOptions: { globals: globals.nodeBuiltin }
  },
  {
    ...js.configs.recommended,
    files: ['public/**/*.js'],
    languageOptions: { globals: globals.browser },
    rules: { ...js.configs.recommended.rules, 'no-empty': ['error', { allowEmptyCatch: true }] }
  }
];
