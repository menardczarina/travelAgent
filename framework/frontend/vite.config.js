import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  // 相对路径 base：兼容 GitHub Pages 子路径（/travelAgent/）与任意静态托管
  base: './',
  // 本地开发：前端用相对路径 /api，代理到本机 FastAPI 后端（8000）
  // 部署到 Cloudflare 后由 Worker 同域提供 /api，无需此代理
  server: {
    proxy: {
      '/api/v1': { target: 'http://127.0.0.1:8000', changeOrigin: true },
      '/api': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
        rewrite: (path) => (path === '/api' ? '/' : path),
      },
    },
  },
})
