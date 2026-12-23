import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react-swc'

export default defineConfig({
  plugins: [react()],
  test: { environment: 'jsdom', include: ['src/__tests__/**/*.test.{js,jsx}'], testTimeout: 30000 }
})
