import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  base: './',
  build: {
    rollupOptions: {
      input: {
        app: fileURLToPath(new URL('./index.html', import.meta.url)),
        scarlet: fileURLToPath(new URL('./scarlet.html', import.meta.url)),
      },
    },
  },
  plugins: [react()],
})
