import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  // Relative paths, so the built site works from any folder (GitHub Pages serves it
  // from /table-tales/, not from the root). Screens use #/ addresses, so no server setup is needed.
  base: './',
  plugins: [react()],
})
