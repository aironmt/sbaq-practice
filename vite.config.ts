import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'
import { offlinePlugin } from './scripts/offline-plugin.ts'

export default defineConfig({
  // Relative links let the app work from any web address, including GitHub Pages.
  base: './',
  plugins: [react(), offlinePlugin()],
  test: { include: ['tests/**/*.test.ts'] },
})
