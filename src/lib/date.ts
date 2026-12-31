const DATE_FORMAT = new Intl.DateTimeFormat("en", {
  year: "numeric",
  month: "long",
  day: "numeric",
  timeZone: "UTC",
})

const toDate = (iso: string) => new Date(iso + "T00:00:00Z")

export const formatDate = (iso: string): string => DATE_FORMAT.format(toDate(iso))

export const formatRssDate = (iso: string): string => toDate(iso).toUTCString()
