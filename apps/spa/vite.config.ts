import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Resolves the aliases declared in tsconfig.json
  resolve: { tsconfigPaths: true },
  server: {
    proxy: {
      // The gateway has no CORS and no prefix: /api/articles -> :3000/articles
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
        // Without this, the browser never learns that the gateway stopped and its
        // event streams (SSE) stay open on nothing
        configure: (proxy) => {
          proxy.on('proxyRes', (gatewayResponse, _request, response) => {
            gatewayResponse.on('close', () => {
              if (!gatewayResponse.complete) {
                response.destroy();
              }
            });
          });
        },
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
    },
  },
});
