import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// En desarrollo, /api se reenvía al backend para no necesitar CORS.
export default defineConfig({
  plugins: [react()],
  server: { proxy: { '/api': 'http://localhost:5223' } },
  test: { environment: 'node', include: ['src/**/*.test.ts'] },
})
