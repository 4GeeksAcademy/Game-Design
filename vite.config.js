import { defineConfig } from "vite";

export default defineConfig(({ command }) => ({
  root: "./src",

  // Audio and other static assets live in the repository-level public/ folder,
  // not src/public/. Explicitly tell Vite to copy and serve that directory.
  publicDir: "../public",

  // GitHub Pages needs the repository path, while Vercel serves from the
  // domain root. Local development also uses the domain root.
  // Vercel sets VERCEL=1 automatically during its builds.
  base:
    process.env.VERCEL === "1"
      ? "/"
      : command === "build"
        ? "/Game-Design/"
        : "/",

  build: {
    outDir: "../dist",
  },

  server: {
    host: "0.0.0.0",
    port: 3000,
    strictPort: true,
  },
}));
