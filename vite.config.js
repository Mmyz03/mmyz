import { defineConfig, loadEnv } from "vite";
import { readFileSync } from "node:fs";
import handler from "./api/whisper.js";
export default defineConfig(({ mode }) => {
  Object.assign(process.env, loadEnv(mode, process.cwd(), ""));
  const base = new URL(process.env.SITE_URL || "https://mmyz.vercel.app")
    .origin;
  const files = {
    "/robots.txt": "User-agent: *\nAllow: /\nSitemap: " + base + "/sitemap.xml",
    "/sitemap.xml":
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>' +
      base +
      "/</loc></url></urlset>",
  };
  function setup(server) {
    server.middlewares.use((req, res, next) => {
      const path = req.url.split("?")[0];
      if (path === "/api/whisper") return handler(req, res);
      if (files[path]) return res.end(files[path]);
      if (
        req.headers.accept?.includes("text/html") &&
        !["/", "/index.html"].includes(path)
      ) {
        res.writeHead(404, { "Content-Type": "text/html" });
        return res.end(readFileSync("public/404.html"));
      }
      next();
    });
  }
  return {
    plugins: [
      {
        name: "portfolio",
        transformIndexHtml: (html) => html.replaceAll("__SITE__", base),
        configureServer: setup,
        configurePreviewServer: setup,
        generateBundle() {
          for (const [key, source] of Object.entries(files))
            this.emitFile({ type: "asset", fileName: key.slice(1), source });
        },
      },
    ],
  };
});
