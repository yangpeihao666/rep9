import { defineConfig } from 'vitest/config'
import vue from '@vitejs/plugin-vue'

// Vite + Vitest 共用配置：单测只跑纯逻辑（node 环境即可，无需 jsdom）
export default defineConfig({
  plugins: [vue()],
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
})
