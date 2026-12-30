import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const config = defineConfig({
  root: "client",
  plugins: [react()],
  build: { outDir: "../dist", emptyOutDir: true },
  server: { proxy: { "/api": "http://127.0.0.1:5000" } },
});

export default config;
