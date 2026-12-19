import { fileURLToPath, URL } from 'node:url'

import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import vueDevTools from 'vite-plugin-vue-devtools'
// https://vite.dev/config/
export default defineConfig(({ command, mode }) => {
  const isWebProd = command === 'build' && mode !== 'native'

  return {
    base: isWebProd ? '/talktome/' : '/',

    build: {
      outDir: mode === 'native'
        ? 'dist-native'
        : 'dist',

      emptyOutDir: true,
      rollupOptions: {
        input: {
          main: fileURLToPath(new URL('./index.html', import.meta.url)),
          overlay: fileURLToPath(new URL('./overlay.html', import.meta.url)),
        },
      },
    },
    plugins: [
      vue(),
      vueDevTools(),
      VitePWA({
        registerType: 'autoUpdate',
        workbox: {
          globPatterns: ['**/*.{js,css,html,ico,png,webp,webm,wasm}'],
          cleanupOutdatedCaches: true,
          skipWaiting: true,
          clientsClaim: true,
        },
        manifest: {
          name: 'TalkToMe',
          short_name: 'TalkToMe',
          theme_color: '#0f1724',
          background_color: '#0f1724',
          display: 'standalone',
        },
      }),

    ],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
  }
})
