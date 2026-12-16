import js from '@eslint/js'
import ts from 'typescript-eslint'

export default [
  { ignores: ['**/dist/**', '**/dist-demo/**', 'coverage/**'] },
  js.configs.recommended,
  ...ts.configs.recommended,
]
