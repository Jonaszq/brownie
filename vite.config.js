import { defineConfig } from 'vite';

// base './' — działa i na GitHub Pages (podkatalog repo), i lokalnie
export default defineConfig({
  base: './',
  build: { assetsInlineLimit: 0, chunkSizeWarningLimit: 2000 },
});
