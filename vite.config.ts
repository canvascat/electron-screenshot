import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite-plus'

export default defineConfig({
  base: './',
  plugins: [vue()],
  resolve: {
    tsconfigPaths: true,
  },
  fmt: {
    singleQuote: true,
    semi: false,
  },
  lint: {
    ignorePatterns: ['dist/**', 'node_modules/**'],
  },
  test: {
    include: ['src/**/*.spec.ts'],
  },
})
