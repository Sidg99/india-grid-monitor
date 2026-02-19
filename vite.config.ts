import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    proxy: {
      // Proxy /em-api → Electricity Maps API to avoid browser CORS issues
      '/em-api': {
        target: 'https://api.electricitymaps.com',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/em-api/, ''),
        secure: true,
      },
    },
  },
})
