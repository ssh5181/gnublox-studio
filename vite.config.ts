/// <reference types="vitest/config" />
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { editorApiPlugin } from './server/devApi.ts'

export default defineConfig({
  plugins: [react(), tailwindcss(), editorApiPlugin()],
  build: {
    // 해시가 붙는 번들은 /static/에 둔다 (장기 캐시). public/assets/의 로고는 해시가 없어 짧게 캐시한다.
    assetsDir: 'static',
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts', 'server/**/*.test.ts'],
  },
})
