import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { offlineBuild } from './build/offline.mjs'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), offlineBuild()],
})
