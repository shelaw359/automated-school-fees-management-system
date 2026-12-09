import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  // The backend only allows this address, so fail loudly instead of moving to another port.
  server: { port: 5173, strictPort: true },
  // "npm run preview" serves the production build on the same address, for testing the installable app.
  preview: { port: 5173, strictPort: true },
})