import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["favicon.svg", "icons/*.png"],
      manifest: {
        name: "Crop Doctor",
        short_name: "CropDoc",
        description: "AI-powered crop disease detection for offline farmers",
        theme_color: "#2D6A4F",
        background_color: "#F4F1EB",
        display: "standalone",
        orientation: "portrait",
        icons: [
          { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" }
        ]
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,ico,png,svg}"],
        runtimeCaching: [{
          urlPattern: /^https:\/\/api\./,
          handler: "NetworkFirst",
          options: { cacheName: "api-cache", networkTimeoutSeconds: 10 }
        }]
      }
    })
  ],
  server: {
    port: 5173,
    proxy: {
      "/analyze": "http://localhost:3001",
      "/health":  "http://localhost:3001"
    }
  }
});
