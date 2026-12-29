import { readFileSync } from "node:fs";
import path from "path";
import { fileURLToPath } from "url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";
import { viteSingleFile } from "vite-plugin-singlefile";
import { storeConfigs } from "./src/config/stores";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // Mock is used by development/preview; explicit `api` and `api-dev` modes use the API.
  // The exact alias keeps mock modules out of the API production graph.
  const implementation = ["api", "api-dev", "myket", "bazaar"].includes(mode) ? "api" : "mock";
  const storeBuild = mode === "myket" || mode === "bazaar" ? mode : "web";
  if (!(storeBuild in storeConfigs)) throw new Error(`Unknown store build: ${storeBuild}`);
  const devI18nPath = path.resolve(__dirname, "src/i18n/fa.json");

  // The product messages stay in fa.json for typed t() calls. In every API-family
  // production build, remove strings used exclusively by the lazy dev panel and UI gallery.
  const apiBuild = ["api", "myket", "bazaar"].includes(mode);
  const excludeDevI18n = {
    name: "exclude-dev-only-i18n",
    enforce: "pre" as const,
    resolveId(source: string, importer?: string) {
      if (!apiBuild || !importer || !source.startsWith(".")) return null;
      const importerPath = importer.split("?")[0];
      if (path.resolve(path.dirname(importerPath), source) !== devI18nPath) return null;
      return "\0sarevaqt-api-i18n";
    },
    load(id: string) {
      if (id !== "\0sarevaqt-api-i18n") return null;
      const messages = JSON.parse(readFileSync(devI18nPath, "utf8")) as Record<string, unknown>;
      for (const key of ["preview", "dev", "devUi"]) delete messages[key];
      const frontend = messages.frontend;
      if (frontend && typeof frontend === "object") delete (frontend as Record<string, unknown>).demoAdmin;
      return `export default ${JSON.stringify(messages)};`;
    },
  };

  return {
    define: { __SAR_VAQHT_STORE__: JSON.stringify(storeBuild) },
    plugins: [excludeDevI18n, react(), tailwindcss(), viteSingleFile()],
    // The preview proxy reaches the dev server under a generated host name.
    server: {
      allowedHosts: true,
      proxy: mode === "api-dev" ? { "/api": "http://127.0.0.1:3000" } : undefined,
    },
    resolve: {
      alias: [
        {
          find: /^@\/services\/impl$/,
          replacement: path.resolve(__dirname, `src/services/impl/${implementation}.ts`),
        },
        {
          find: /^@\/lib\/media$/,
          replacement: path.resolve(__dirname, apiBuild ? "src/lib/mediaApi.ts" : "src/lib/media.ts"),
        },
        { find: "@", replacement: path.resolve(__dirname, "src") },
      ],
    },
    test: { exclude: ["**/node_modules/**", "**/dist/**", "server/**"] },
  };
});
