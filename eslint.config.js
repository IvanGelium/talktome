import antfu from '@antfu/eslint-config'

export default antfu(
  {
    formatters: true,
    vue: true,
  },
  {
    ignores: [
      'src/features/drawing/wasm/libmypaint.mjs',
      'vendor/**',
    ],
  },
)
