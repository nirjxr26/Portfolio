import { createHash } from "node:crypto"
import { SITE_NAME, SOCIAL_LINKS } from "../data/site"

export interface BreadcrumbSchemaItem {
  label: string
  href?: string
}

export interface PageSchemaOptions {
  title: string
  description: string
  url: string
  type?: string
  headline?: string
  datePublished?: string
  dateModified?: string
  codeRepository?: string
  breadcrumbs?: BreadcrumbSchemaItem[]
}

function breadcrumbUrl(item: BreadcrumbSchemaItem, pageUrl: string, siteURL: string): string {
  if (!item.href) return pageUrl
  const url = new URL(item.href, siteURL)
  if (url.pathname !== "/" && !url.pathname.endsWith("/")) url.pathname = url.pathname + "/"
  return url.href
}

export function createStructuredData(siteURL: string, page: PageSchemaOptions): string {
  const personId = `${siteURL}#person`
  const websiteId = `${siteURL}#website`
  const pageId = `${page.url}#webpage`
  const pageNode =
    page.type === "BlogPosting"
      ? {
          "@type": "BlogPosting",
          "@id": `${page.url}#article`,
          headline: page.headline ?? page.title,
          name: page.title,
          description: page.description,
          url: page.url,
          datePublished: page.datePublished,
          ...(page.dateModified ? { dateModified: page.dateModified } : {}),
          author: { "@id": personId },
          publisher: { "@id": personId },
          mainEntityOfPage: { "@type": "WebPage", "@id": pageId },
          inLanguage: "en",
        }
      : {
          "@type": page.type ?? "WebPage",
          "@id": pageId,
          name: page.title,
          description: page.description,
          url: page.url,
          ...(page.type === "ProfilePage" ? { mainEntity: { "@id": personId } } : {}),
          ...(page.codeRepository ? { codeRepository: page.codeRepository } : {}),
          isPartOf: { "@id": websiteId },
          publisher: { "@id": personId },
          inLanguage: "en",
        }

  return JSON.stringify({
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Person",
        "@id": personId,
        name: SITE_NAME,
        url: siteURL,
        sameAs: [
          SOCIAL_LINKS.github,
          SOCIAL_LINKS.linkedin,
          SOCIAL_LINKS.x,
          SOCIAL_LINKS.instagram,
        ],
      },
      {
        "@type": "WebSite",
        "@id": websiteId,
        name: SITE_NAME,
        url: siteURL,
        publisher: { "@id": personId },
        inLanguage: "en",
      },
      pageNode,
      ...(page.breadcrumbs?.length
        ? [
            {
              "@type": "BreadcrumbList",
              "@id": page.url + "#breadcrumb",
              itemListElement: page.breadcrumbs.map((item, index) => ({
                "@type": "ListItem",
                position: index + 1,
                name: item.label,
                item: breadcrumbUrl(item, page.url, siteURL),
              })),
            },
          ]
        : []),
    ],
  }).replace(/</g, "\\u003c")
}

export function structuredDataHash(structuredData: string): string {
  return createHash("sha256").update(structuredData).digest("base64")
}
