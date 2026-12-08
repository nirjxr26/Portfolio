export interface TreeLine {
  prefix: string
  label: string
  href?: string
  strong?: boolean
  suffix?: { href: string; text: string }
}
