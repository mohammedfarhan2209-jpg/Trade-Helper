import js from '@eslint/js'
import ts from 'typescript-eslint'

export default [
  { ignores: ['**/dist/**', '**/dist-demo/**', '**/dist-private/**', 'coverage/**', '**/.wrangler/**'] },
  js.configs.recommended,
  ...ts.configs.recommended,
]
