import { defineConfig } from "astro/config"
import { SITE_URL, siteTextDevPlugin, siteTextIntegration } from "./tools/astro/site-text.mjs"

export default defineConfig({
  site: SITE_URL,
  compressHTML: true,
  devToolbar: {
    enabled: false,
  },
  integrations: [siteTextIntegration()],
  vite: {
    plugins: [siteTextDevPlugin()],
    server: {
      headers: {
        "Cache-Control": "no-cache",
      },
    },
  },
  build: {
    inlineStylesheets: "never",
  },
})
