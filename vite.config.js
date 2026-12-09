import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) }, // '@/api' -> src/api
  },
  // Vitest configuration (npm test). See "Tests" in the README.
  test: {
    environment: 'happy-dom', // browser-like globals: localStorage, FormData, document...
    globals: true, // lets React Testing Library clean up the DOM after each test
    include: ['tests/**/*.test.{js,jsx}'],
    unstubGlobals: true, // undo vi.stubGlobal (the fetch mocks) after each test
    restoreMocks: true,
  },
})