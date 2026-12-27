import { defineConfig } from 'vite'

const proxy = {
  '/api': {
    target: process.env.API_TARGET || 'http://127.0.0.1:3001',
    rewrite: path => path.slice(4)
  }
}
export default defineConfig({
  server: { host: '127.0.0.1', port: 3319, strictPort: true, proxy },
  preview: { proxy }
})
