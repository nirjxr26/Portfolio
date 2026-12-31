export interface BreadcrumbItem {
  label: string
  href?: string
}

export interface PageHeadProps {
  title: string
  description: string
  canonicalURL: string
  structuredData: string
  robots?: string
  ogType?: "website" | "article"
  datePublished?: string
  dateModified?: string
  withFeeds?: boolean
}
