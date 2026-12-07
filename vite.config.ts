import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'
import { contentApiPlugin } from './vite-plugin-content-api.ts'

// https://vite.dev/config/
export default defineConfig({
  plugins: [vue(), vueDevTools(), contentApiPlugin()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  build: {
    rollupOptions: {
      input: {
        main: fileURLToPath(new URL('./index.html', import.meta.url)),
        admin: fileURLToPath(new URL('./admin.html', import.meta.url)),
      },
    },
  },
  preview: {
    // 允许通过内网穿透域名访问线上预览
    allowedHosts: true,
  },
})
