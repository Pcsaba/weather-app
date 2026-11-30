import eslint from '@eslint/js';
import { defineConfig } from 'eslint/config';
import reactHooks from 'eslint-plugin-react-hooks';
import tseslint from 'typescript-eslint';

export default defineConfig(
  {
    ignores: [
      'dist/**',
      'coverage/**',
      'playwright-report/**',
      'test-results/**',
    ],
  },
  eslint.configs.recommended,
  ...tseslint.configs.recommendedTypeChecked.map((config) => ({
    ...config,
    files: ['**/*.{ts,tsx}'],
  })),
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    plugins: {
      'react-hooks': reactHooks,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-unsafe-assignment': 'error',
      '@typescript-eslint/no-unsafe-argument': 'error',
      '@typescript-eslint/no-unsafe-call': 'error',
      '@typescript-eslint/no-unsafe-member-access': 'error',
      '@typescript-eslint/no-unsafe-return': 'error',
      '@typescript-eslint/no-floating-promises': 'error',
      '@typescript-eslint/no-misused-promises': 'error',
      '@typescript-eslint/no-non-null-assertion': 'error',
      '@typescript-eslint/ban-ts-comment': 'error',
    },
  },
  {
    files: ['**/*.js'],
    languageOptions: {
      globals: {
        process: 'readonly',
      },
    },
  },
  {
    files: ['src/features/weather/domain/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: [
                '**/application/**',
                '**/infrastructure/**',
                '**/app/**',
                'axios',
                'zod',
                'react',
                '@tanstack/**',
                '@mui/**',
              ],
              message:
                'Domain code must remain independent of application, infrastructure, and UI modules.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/features/weather/application/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: [
                '**/infrastructure/**',
                '**/app/**',
                'axios',
                'zod',
                'react',
                '@tanstack/**',
                '@mui/**',
              ],
              message:
                'Application contracts must not depend on infrastructure or UI modules.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/features/weather/infrastructure/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['**/app/**', 'react', '@tanstack/**', '@mui/**'],
              message:
                'Infrastructure adapters must not depend on the application composition root or UI.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/features/weather/orchestration/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: [
                '**/infrastructure/**',
                '**/app/**',
                'axios',
                'zod',
                '@mui/**',
              ],
              message:
                'Weather orchestration may use domain models, provider ports, and query tools, but must not depend on concrete adapters or UI components.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/app/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['**/features/weather/infrastructure/**'],
              message:
                'Only the composition root may import concrete weather infrastructure adapters.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/app/compositionRoot.ts'],
    rules: {
      'no-restricted-imports': 'off',
    },
  },
);
