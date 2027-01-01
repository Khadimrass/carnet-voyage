/// <reference types="vitest" />
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";
import { defineConfig } from "vite";

export default defineConfig({
  build: {
    assetsInlineLimit: 0,
    rollupOptions: { output: { assetFileNames: (a) => (a.names?.[0]?.endsWith(".svg") ? "assets/drapeaux/[name]-[hash][extname]" : "assets/[name]-[hash][extname]") } },
  },
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["favicon.svg"],
      manifest: {
        name: "Carnet de voyage",
        short_name: "Carnet",
        description: "Dépenses de voyage hors ligne, multi-devises, avec lecture des tickets.",
        lang: "fr",
        start_url: "/",
        display: "standalone",
        background_color: "#fff5f8",
        theme_color: "#fbc3dd",
        icons: [
          { src: "icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "icon-512.png", sizes: "512x512", type: "image/png" },
          { src: "icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,svg,png,woff2}"],
        globIgnores: ["apercu.png", "ocr/**", "assets/drapeaux/**"],
        runtimeCaching: [
          {
            // Drapeaux : gardés hors ligne une fois affichés, pas téléchargés d'avance.
            urlPattern: ({ url }) => url.pathname.includes("/assets/drapeaux/"),
            handler: "CacheFirst",
            options: { cacheName: "drapeaux", expiration: { maxEntries: 260 } },
          },
          {
            // Modèle de lecture des tickets (Tesseract) : téléchargé une fois, gardé hors ligne.
            urlPattern: ({ url }) => url.pathname.includes("/ocr/"),
            handler: "CacheFirst",
            options: { cacheName: "ocr-model", expiration: { maxEntries: 20, maxAgeSeconds: 60 * 60 * 24 * 365 }, cacheableResponse: { statuses: [0, 200] } },
          },
          {
            urlPattern: ({ url }) => url.pathname.includes("currency-api") || url.hostname.endsWith("currency-api.pages.dev"),
            handler: "NetworkFirst",
            options: { cacheName: "rates", networkTimeoutSeconds: 6, expiration: { maxEntries: 4 } },
          },
        ],
      },
    }),
  ],
  test: {
    environment: "jsdom",
    setupFiles: ["tests/setup.ts"],
  },
});
