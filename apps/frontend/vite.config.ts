import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'auto',
      manifest: {
        name: 'NatiCake',
        short_name: 'NatiCake',
        description: 'Pedidos, cocina, caja y WhatsApp de NatiCake.',
        lang: 'es',
        // PNGs for installability (Android needs 192 and 512) and a full-bleed maskable icon
        // whose brand bow stays inside the safe zone; the SVG serves every other size.
        icons: [
          { src: '/pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/pwa-512.png', sizes: '512x512', type: 'image/png' },
          {
            src: '/pwa-maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
          { src: '/icon.svg', sizes: 'any', type: 'image/svg+xml' },
        ],
        // The installed app is for the staff: it opens at sign-in (which skips to their screen).
        start_url: '/login',
        scope: '/',
        display: 'standalone',
        background_color: '#fff7f0',
        theme_color: '#f57eb6',
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
        navigateFallback: 'index.html',
        runtimeCaching: [],
        navigateFallbackDenylist: [/^\/api\//, /^\/uploads\//],
        // Staff push notifications: show them and open the chat when tapped (public/push-sw.js).
        importScripts: ['push-sw.js'],
      },
      devOptions: {
        enabled: false,
      },
    }),
  ],
  server: {
    proxy: {
      // Mirrors the Vercel rewrite in vercel.json: /api/health -> <backend>/health.
      // The backend port must match PORT in apps/backend/.env.
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
      '/uploads': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
    },
  },
});
