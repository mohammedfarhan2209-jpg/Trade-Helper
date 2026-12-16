import js from '@eslint/js'
import ts from 'typescript-eslint'

export default [
  {
    ignores: ['**/.wrangler/**', '**/dist/**', '**/dist-demo/**', '**/dist-private/**', '**/dist-public/**', 'coverage/**'],
  },
  js.configs.recommended,
  ...ts.configs.recommended,
]
