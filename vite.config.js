import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

// Compilación de la librería: dist/rail-san-francisco.{js,umd.cjs,css}.
export default defineConfig({
  plugins: [vue()],
  build: {
    lib: {
      entry: fileURLToPath(new URL('./src/index.js', import.meta.url)),
      name: 'RailSanFrancisco',
      fileName: 'rail-san-francisco',
      cssFileName: 'rail-san-francisco',
    },
    rollupOptions: {
      external: ['vue'],
      output: { globals: { vue: 'Vue' }, exports: 'named' },
    },
  },
  test: {
    environment: 'jsdom',
  },
});
