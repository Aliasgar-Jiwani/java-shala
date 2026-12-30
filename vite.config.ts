import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// "./" makes the site work in any folder, such as /javashala/ on GitHub Pages.
export default defineConfig({
  base: './',
  plugins: [react()],
  build: { target: 'es2022', chunkSizeWarningLimit: 700 },
});
