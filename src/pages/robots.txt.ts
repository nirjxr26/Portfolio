import type { APIRoute } from "astro"

export const GET: APIRoute = ({ site }) => {
  if (!site) throw new Error("The site URL is required to generate robots.txt.")

  return new Response(
    `# robots.txt for ${site.origin}

User-agent: *
Allow: /

# AI training crawlers: opted out
User-agent: GPTBot
User-agent: ClaudeBot
User-agent: anthropic-ai
User-agent: CCBot
User-agent: Google-Extended
User-agent: Applebot-Extended
User-agent: Meta-ExternalAgent
User-agent: Bytespider
Disallow: /

Sitemap: ${new URL("/sitemap.xml", site).href}
`,
    {
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    },
  )
}
