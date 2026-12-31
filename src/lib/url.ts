const EXTERNAL_URL = /^https?:\/\//

export const isExternalUrl = (href: string) => EXTERNAL_URL.test(href)

export const getExternalLinkAttributes = (href: string) =>
  isExternalUrl(href) ? { target: "_blank", rel: "noopener noreferrer" } : {}
