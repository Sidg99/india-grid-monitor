import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    proxy: {
      '/npp-api': {
        target: 'https://npp.gov.in/dashBoard',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/npp-api/, ''),
        secure: true,
      },
      '/iex-api': {
        target: 'https://www.iexindia.com',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/iex-api/, ''),
        secure: true,
      },
    },
  },
});
