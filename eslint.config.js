import js from '@eslint/js';
import globals from 'globals';
import react from 'eslint-plugin-react';
import reactHooks from 'eslint-plugin-react-hooks';

export default [
  {
    ignores: ['build/**', 'dist/**', 'node_modules/**', 'coverage/**', 'dev-dist/**'],
  },

  js.configs.recommended,
  react.configs.flat.recommended,
  react.configs.flat['jsx-runtime'],
  reactHooks.configs.flat.recommended,

  {
    files: ['**/*.{js,jsx}'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: {
        ...globals.browser,
        ...globals.node,
      },
      parserOptions: {
        ecmaFeatures: { jsx: true },
      },
    },
    settings: {
      react: { version: 'detect' },
    },
    rules: {
      // React import kept for clarity in some files even though the JSX
      // runtime doesn't require it.
      'no-unused-vars': ['warn', { varsIgnorePattern: '^React$' }],
      'no-console': ['warn', { allow: ['warn', 'error'] }],
      'react-hooks/exhaustive-deps': 'warn',
      // New compiler-powered rules in react-hooks v7: advisory here, not
      // failures — the flagged patterns (latest-ref mirroring, setState in
      // mount effects) are intentional in this codebase.
      'react-hooks/refs': 'warn',
      'react-hooks/set-state-in-effect': 'warn',
      'react-hooks/purity': 'warn',
      'react-hooks/immutability': 'warn',
      'react-hooks/static-components': 'warn',
      'react/prop-types': 'off',
      // Stylistic, not correctness — keep as warnings so they don't fail lint.
      'react/no-unescaped-entities': 'warn',
    },
  },

  {
    // The API: CommonJS on Node, tested with Jest, printing to the server log
    files: ['server/**/*.js', 'api/**/*.js'],
    languageOptions: {
      sourceType: 'commonjs',
      globals: { ...globals.node },
    },
    rules: {
      'no-console': 'off',
      // Express needs all four arguments of an error handler
      'no-unused-vars': ['warn', { argsIgnorePattern: '^_' }],
    },
  },

  {
    files: ['server/**/*.test.js', 'server/tests/**'],
    languageOptions: { globals: { ...globals.jest } },
  },

  {
    // Test files get the Vitest globals (globals: true in vite.config.js)
    files: ['src/**/*.test.{js,jsx}', 'src/setupTests.js', 'src/tests/**'],
    languageOptions: {
      globals: {
        vi: 'readonly',
        describe: 'readonly',
        it: 'readonly',
        test: 'readonly',
        expect: 'readonly',
        beforeEach: 'readonly',
        afterEach: 'readonly',
        beforeAll: 'readonly',
        afterAll: 'readonly',
      },
    },
  },
];
