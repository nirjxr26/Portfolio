import { createHash } from "node:crypto"
import { SITE_NAME, SOCIAL_LINKS, absoluteUrl } from "../data/site"
import type { BreadcrumbItem } from "./page"

interface PageSchemaOptions {
  title: string
  description: string
  url: string
  type?: string
  headline?: string
  datePublished?: string
  dateModified?: string
  breadcrumbs?: BreadcrumbItem[]
}

interface SchemaIds {
  person: string
  website: string
  page: string
}

function getBreadcrumbUrl(item: BreadcrumbItem, pageUrl: string, siteURL: string): string {
  if (!item.href) return pageUrl
  const url = new URL(item.href, siteURL)
  if (url.pathname !== "/" && !url.pathname.endsWith("/")) url.pathname = url.pathname + "/"
  return url.href
}

const createPersonNode = (siteURL: string) => ({
  "@type": "Person",
  "@id": `${siteURL}#person`,
  name: SITE_NAME,
  url: siteURL,
  sameAs: [SOCIAL_LINKS.github, SOCIAL_LINKS.linkedin, SOCIAL_LINKS.x, SOCIAL_LINKS.instagram],
})

const createWebsiteNode = (siteURL: string, ids: SchemaIds) => ({
  "@type": "WebSite",
  "@id": ids.website,
  name: SITE_NAME,
  url: siteURL,
  publisher: { "@id": ids.person },
  inLanguage: "en",
})

const createArticleNode = (page: PageSchemaOptions, ids: SchemaIds) => ({
  "@type": "BlogPosting",
  "@id": `${page.url}#article`,
  headline: page.headline ?? page.title,
  name: page.title,
  description: page.description,
  url: page.url,
  datePublished: page.datePublished,
  ...(page.dateModified ? { dateModified: page.dateModified } : {}),
  author: { "@id": ids.person },
  publisher: { "@id": ids.person },
  mainEntityOfPage: { "@type": "WebPage", "@id": ids.page },
  inLanguage: "en",
})

const createPageNode = (page: PageSchemaOptions, ids: SchemaIds) => ({
  "@type": page.type ?? "WebPage",
  "@id": ids.page,
  name: page.title,
  description: page.description,
  url: page.url,
  ...(page.type === "ProfilePage" ? { mainEntity: { "@id": ids.person } } : {}),
  isPartOf: { "@id": ids.website },
  publisher: { "@id": ids.person },
  inLanguage: "en",
})

const createBreadcrumbNode = (page: PageSchemaOptions, siteURL: string) => ({
  "@type": "BreadcrumbList",
  "@id": page.url + "#breadcrumb",
  itemListElement: (page.breadcrumbs ?? []).map((item, index) => ({
    "@type": "ListItem",
    position: index + 1,
    name: item.label,
    item: getBreadcrumbUrl(item, page.url, siteURL),
  })),
})

export function createStructuredData(page: PageSchemaOptions, siteURL = absoluteUrl("/")): string {
  const ids: SchemaIds = {
    person: `${siteURL}#person`,
    website: `${siteURL}#website`,
    page: `${page.url}#webpage`,
  }
  const pageNode =
    page.type === "BlogPosting" ? createArticleNode(page, ids) : createPageNode(page, ids)

  return JSON.stringify({
    "@context": "https://schema.org",
    "@graph": [
      createPersonNode(siteURL),
      createWebsiteNode(siteURL, ids),
      pageNode,
      ...(page.breadcrumbs?.length ? [createBreadcrumbNode(page, siteURL)] : []),
    ],
  }).replace(/</g, "\\u003c")
}

export function hashStructuredData(structuredData: string): string {
  return createHash("sha256").update(structuredData).digest("base64")
}
