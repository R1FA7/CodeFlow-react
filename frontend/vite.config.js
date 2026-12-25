import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { loadEnv } from "vite";
import { defineConfig } from "vitest/config";

const PRIVATE = ["/overview", "/submissions", "/snippets", "/settings", "/host-contest", "/admin", "/login"];

/** Writes robots.txt, pointing at the sitemap that the backend builds from the live problems. */
const robots = (site) => ({
  name: "robots",
  generateBundle() {
    const lines = ["User-agent: *", ...PRIVATE.map((p) => `Disallow: ${p}`)];
    if (site) lines.push("", `Sitemap: ${site.replace(/\/$/, "")}/sitemap.xml`);
    this.emitFile({ type: "asset", fileName: "robots.txt", source: `${lines.join("\n")}\n` });
  },
});

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "VITE_");
  return {
    plugins: [
      tailwindcss(),
      react({ babel: { plugins: [["babel-plugin-react-compiler"]] } }),
      robots(env.VITE_SITE_URL),
    ],
    build: {
      rollupOptions: {
        output: {
          // Libraries change less often than the app, so returning visitors keep them cached.
          manualChunks: (id) =>
            /node_modules\/(react|react-dom|react-router|react-router-dom|scheduler|@tanstack)\//.test(id) ? "vendor" : undefined,
        },
      },
    },
    test: { environment: "jsdom", include: ["tests/**/*.test.{js,jsx}"], testTimeout: 20_000 },
  };
});
