import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    strictPort: true,
    // Google's sign-in button asks for this on http://localhost
    headers: { 'Referrer-Policy': 'no-referrer-when-downgrade' },
    proxy: { '/api': 'http://127.0.0.1:8000' },
  },
})
