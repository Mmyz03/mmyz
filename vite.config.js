import { defineConfig, loadEnv } from "vite";
import { readFileSync, readdirSync } from "node:fs";
import handler from "./api/whisper.js";
const { headers } = JSON.parse(
  readFileSync(new URL("./vercel.json", import.meta.url), "utf8"),
);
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
  // A new-tab PDF navigation also advertises text/html. Let Vite serve
  // the actual public documents before applying our custom 404.
  const documents = new Set(
    readdirSync("public")
      .filter((name) => name.endsWith(".pdf"))
      .map((name) => "/" + encodeURIComponent(name)),
  );
  function setup(server) {
    server.middlewares.use((req, res, next) => {
      const path = req.url.split("?")[0];
      if (path === "/api/whisper") return handler(req, res);
      if (documents.has(path)) return next();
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
    preview: {
      headers: Object.fromEntries(
        headers[0].headers.map(({ key, value }) => [key, value]),
      ),
    },
    plugins: [
      {
        name: "portfolio",
        transformIndexHtml(html, context) {
          // Inline the small entry stylesheet on this single-page build to avoid a blocking request.
          return html
            .replaceAll("__SITE__", base)
            .replace(
              /<link rel="stylesheet"[^>]*href="\/([^"]+)"[^>]*>/g,
              (tag, path) => {
                const css = context.bundle?.[path];
                return css?.type === "asset" &&
                  typeof css.source === "string" &&
                  css.source.length < 32 * 1024
                  ? "<style>" + css.source + "</style>"
                  : tag;
              },
            );
        },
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
