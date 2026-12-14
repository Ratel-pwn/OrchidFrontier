import { defineConfig } from 'vite'
export default defineConfig({
  base: './',
  optimizeDeps: { entries: ['index.html'] },
  build: { target: 'es2022', chunkSizeWarningLimit: 900 },
  server: { strictPort: true },
  preview: { strictPort: true },
})
