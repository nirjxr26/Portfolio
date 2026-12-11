const DATE_FORMAT = new Intl.DateTimeFormat("en", {
  year: "numeric",
  month: "long",
  day: "numeric",
  timeZone: "UTC",
})

export const formatDate = (iso: string): string => DATE_FORMAT.format(new Date(iso + "T00:00:00Z"))
