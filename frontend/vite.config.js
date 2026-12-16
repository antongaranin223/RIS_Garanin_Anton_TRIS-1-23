import process from 'node:process'
import { fileURLToPath, URL } from 'node:url'

import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'
import { mockApiPlugin } from './vite-mock-api.js'

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  plugins: [
    vue(),
    vueDevTools(),
    // Учебный mock API: /api/work-orders на dev-сервере (src/api/mockWorkOrders.js).
    loadEnv(mode, process.cwd()).VITE_USE_MOCK === 'true' && mockApiPlugin(),
  ],
  // Порт клиента из схемы ЛР2 (docs/architecture.md)
  server: {
    port: 5173,
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
}))
