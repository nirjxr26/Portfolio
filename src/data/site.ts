import siteData from "./site.json"

export const SITE_URL = siteData.url
export const SITE_NAME = siteData.name
export const SITE_DESCRIPTION = siteData.description
export const SITE_HOME_DESCRIPTION = siteData.homeDescription
export const SOCIAL_LINKS = siteData.socials

export const pageTitle = (title: string) => `${title} | ${SITE_NAME}`
