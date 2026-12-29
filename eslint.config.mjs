import ts from 'typescript-eslint'
export default [
  ...ts.configs.recommended,
  { ignores: ['snapshot/**','personal/**','dist/**','artifacts/**','.astro/**'] },
]
