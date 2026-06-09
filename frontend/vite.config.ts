import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 5173,
    strictPort: false,
    proxy: {
      '/api/dadata': {
        target: 'https://suggestions.dadata.ru',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/dadata/, ''),
        secure: false
      }
    }
  }
})