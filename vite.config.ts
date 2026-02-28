import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const emToken = env.ELECTRICITY_MAPS_TOKEN || env.VITE_ELECTRICITY_MAPS_TOKEN;

  return {
    plugins: [react()],
    server: {
      port: 3000,
      proxy: {
        // Proxy /em-api -> Electricity Maps API and inject auth-token server-side.
        '/em-api': {
          target: 'https://api.electricitymaps.com',
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/em-api/, ''),
          secure: true,
          configure: (proxy) => {
            proxy.on('proxyReq', (proxyReq) => {
              if (emToken) proxyReq.setHeader('auth-token', emToken);
            });
          },
        },
      },
    },
  };
});
