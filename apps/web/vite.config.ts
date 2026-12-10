import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

/** Cloudflare Pages: statik `dist` çıxışı, SPA marşrutları üçün `public/_redirects`. */
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
});
