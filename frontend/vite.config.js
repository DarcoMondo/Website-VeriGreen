import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig({
  plugins: [react()],
  // Read VITE_* variables from the root .env (the same file docker compose uses)
  envDir: path.resolve(__dirname, '..'),
  // COGNITO_* (pool id, client id, region) are public identifiers, safe to expose to the browser
  envPrefix: ['VITE_', 'COGNITO_'],
  // amazon-cognito-identity-js expects Node's `global`
  define: { global: 'globalThis' },
  build: { chunkSizeWarningLimit: 800 }, // html2pdf is lazy-loaded, its chunk is ~670 kB
  server: {
    port: 5173,
    host: true,
    // `npm run dev` proxies /api to the backend (same path nginx uses in Docker)
    proxy: {
      '/api': { target: process.env.API_TARGET || 'http://localhost:5001', changeOrigin: true },
    },
  },
})
