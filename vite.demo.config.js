import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

// Página de demostración (demo/). `npm run dev` la sirve; `npm run build:demo`
// la deja en demo-dist/ lista para GitHub Pages.
export default defineConfig({
  root: 'demo',
  base: './',
  plugins: [vue()],
  build: { outDir: '../demo-dist', emptyOutDir: true },
});
