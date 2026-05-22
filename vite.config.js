import { defineConfig } from 'vite';
import path from 'path';

export default defineConfig({
  build: {
    outDir: 'static/dist',
    emptyOutDir: true,
    manifest: true,
    rollupOptions: {
      input: {
        dashboard: path.resolve(__dirname, 'static/js/dashboard.js'),
        simulation: path.resolve(__dirname, 'static/js/simulation.js'),
      },
      output: {
        entryFileNames: '[name].[hash].js',
        chunkFileNames: '[name].[hash].js',
        manualChunks(id) {
          if (id.includes('chart.js')) {
            return 'chart-vendor';
          }
        },
      },
    },
    sourcemap: false,
  },
});
