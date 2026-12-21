import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // Requests to /api go to the Express server, so for the browser it is one site
    proxy: {
      '/api': 'http://localhost:3000',
    },
  },
})
