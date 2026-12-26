import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
  },
  build: {
    rollupOptions: {
      output: {
        // Pisahkan vendor, data JSON, dan logika game agar bundel awal kecil & mudah di-cache.
        manualChunks(id) {
          if (id.includes('node_modules')) return 'vendor';
          if (id.includes('/src/data/') || id.includes('pixelAssetsManifest')) return 'data';
          if (id.includes('/src/game/')) return 'game';
          return undefined;
        },
      },
    },
    chunkSizeWarningLimit: 600,
  },
});
