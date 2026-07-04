import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // During development the React app runs on port 5173 and the Express API
    // runs on port 4000. This proxy makes any request starting with "/api"
    // get forwarded to the Express server, so from the browser's point of
    // view everything comes from the same place. No CORS headaches.
    proxy: {
      '/api': 'http://localhost:4000',
    },
  },
})
