import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

// Served from https://dan13.me/windhawk-mod-preview/ (GitHub Pages project site)
export default defineConfig({
  base: '/windhawk-mod-preview/',
  plugins: [vue()],
  build: {
    chunkSizeWarningLimit: 700,
  },
});
