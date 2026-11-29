import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  base: './',
  build: { rolldownOptions: { input: { main: 'index.html', kigyoko: 'kigyoko.html' } } },
  plugins: [react()],
})
