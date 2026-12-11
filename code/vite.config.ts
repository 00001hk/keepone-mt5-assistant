import path from 'node:path';
import {fileURLToPath} from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import {defineConfig} from 'vite';

const codeRoot = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  root: codeRoot,
  plugins: [react(), tailwindcss()],
  base: './',
  build: {
    outDir: path.join(codeRoot, 'dist'),
    emptyOutDir: true,
    assetsInlineLimit: 10000000,
    cssCodeSplit: false,
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8787',
        changeOrigin: true,
      },
    },
  },
});
