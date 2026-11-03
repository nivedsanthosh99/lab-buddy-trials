import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath, URL } from "node:url";
import { defineConfig } from "vite";

const designSystemFolder = fileURLToPath(new URL("../design-system", import.meta.url));

// In development, Vite serves the React app and passes /api to Django.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      // The LabFetch components (Nitrile Comfort design system), used straight from their source.
      "@labfetch/ui": `${designSystemFolder}/react/src/index.ts`,
      "@labfetch/design-system": designSystemFolder,
    },
    // The design system has no node_modules of its own; it uses this app's React.
    dedupe: ["react", "react-dom"],
  },
  server: {
    port: 5173,
    fs: { allow: [".", designSystemFolder] },
    proxy: {
      "/api": "http://127.0.0.1:8000",
      "/health": "http://127.0.0.1:8000",
    },
  },
  build: {
    outDir: "dist",
    assetsDir: "assets",
    sourcemap: false,
  },
});
