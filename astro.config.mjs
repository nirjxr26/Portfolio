import { defineConfig } from "astro/config"
import { SITE_URL, siteFilesDevPlugin, siteFilesIntegration } from "./tools/astro/site-files.mjs"

export default defineConfig({
  site: SITE_URL,
  compressHTML: true,
  devToolbar: {
    enabled: false,
  },
  integrations: [siteFilesIntegration()],
  vite: {
    plugins: [siteFilesDevPlugin()],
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
