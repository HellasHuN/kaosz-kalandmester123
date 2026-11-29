import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  base: './',
  build: { rollupOptions: { input: { app: 'index.html', granit: 'granit.html' } } },
  plugins: [react()],
})
