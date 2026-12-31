import siteData from "./site.json"

export const SITE_URL = siteData.url
export const SITE_NAME = siteData.name
export const SITE_DESCRIPTION = siteData.description
export const SITE_HOME_DESCRIPTION = siteData.homeDescription
export const RESUME_PATH = siteData.resume
export const SOCIAL_LINKS = siteData.socials
export const TWITTER_HANDLE = "@" + new URL(SOCIAL_LINKS.x).pathname.slice(1)

export const FOOTER_LINKS = [
  { label: "Resume", href: "/resume/" },
  { label: "RSS", href: "/rss.xml" },
]

export const absoluteUrl = (path = "/") => new URL(path, SITE_URL).href

export const formatPageTitle = (title: string) => `${title} | ${SITE_NAME}`
