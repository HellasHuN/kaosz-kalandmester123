import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  base: "./",
  root: new URL(".", import.meta.url).pathname,
  plugins: [react()],
  build: { outDir: "dist" },
});
