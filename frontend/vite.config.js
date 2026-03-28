import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig({
  // Load `.env` from repo root (same file as Docker Compose / backend) so VITE_* work with `npm run dev`
  envDir: path.resolve(__dirname, '..'),
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  define: {
    global: 'globalThis',
  },
  server: {
    port: 5173,
    host: true,
    allowedHosts: ['verigreen.ddns.net', 'api.verigreen.ddns.net'],
  },
})
