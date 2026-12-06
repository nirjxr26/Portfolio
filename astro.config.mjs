import { defineConfig } from "astro/config"
import { SITE_URL, siteTextDevPlugin, siteTextIntegration } from "./tools/astro/site-text.mjs"

export default defineConfig({
  site: SITE_URL,
  compressHTML: true,
  integrations: [siteTextIntegration()],
  vite: {
    plugins: [siteTextDevPlugin()],
  },
  build: {
    inlineStylesheets: "never",
  },
})
