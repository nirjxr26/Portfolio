import { SOCIAL_LINKS } from "./site"

export interface SocialIcon {
  href: string
  label: string
  text: string
  external?: boolean
  outline?: boolean
  paths: string[]
}

export const socialIcons: SocialIcon[] = [
  {
    href: SOCIAL_LINKS.email,
    label: "Email Nirjar",
    text: "Email",
    outline: true,
    paths: ["M2.5 6.5 12 13l9.5-6.5M4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z"],
  },
  {
    href: SOCIAL_LINKS.x,
    label: "Twitter",
    text: "X",
    external: true,
    paths: ["M22 5.9a8 8 0 0 1-2.36.65 4.12 4.12 0 0 0 1.8-2.27 8.2 8.2 0 0 1-2.6.99 4.1 4.1 0 0 0-7 3.74 11.64 11.64 0 0 1-8.45-4.28 4.1 4.1 0 0 0 1.27 5.47 4.1 4.1 0 0 1-1.86-.51v.05a4.1 4.1 0 0 0 3.29 4.02 4.1 4.1 0 0 1-1.85.07 4.11 4.11 0 0 0 3.83 2.85A8.23 8.23 0 0 1 2 18.38a11.6 11.6 0 0 0 6.29 1.84c7.55 0 11.68-6.25 11.68-11.68l-.01-.53A8.3 8.3 0 0 0 22 5.9Z"],
  },
  {
    href: SOCIAL_LINKS.github,
    label: "GitHub",
    text: "GitHub",
    external: true,
    paths: ["M12 .8a11.2 11.2 0 0 0-3.54 21.83c.56.1.77-.24.77-.54v-2.1c-3.14.68-3.8-1.33-3.8-1.33-.51-1.3-1.26-1.65-1.26-1.65-1.03-.7.08-.69.08-.69 1.14.08 1.74 1.17 1.74 1.17 1.01 1.73 2.65 1.23 3.3.94.1-.73.4-1.23.72-1.51-2.5-.29-5.14-1.25-5.14-5.56 0-1.23.44-2.24 1.17-3.03-.12-.29-.51-1.44.11-2.99 0 0 .95-.3 3.08 1.16a10.7 10.7 0 0 1 5.6 0c2.14-1.46 3.08-1.16 3.08-1.16.62 1.55.23 2.7.12 2.99.73.79 1.16 1.8 1.16 3.03 0 4.32-2.64 5.27-5.16 5.55.41.35.77 1.03.77 2.08v3.1c0 .3.2.65.78.54A11.2 11.2 0 0 0 12 .8Z"],
  },
  {
    href: SOCIAL_LINKS.linkedin,
    label: "LinkedIn",
    text: "LinkedIn",
    external: true,
    paths: ["M5.2 3a2.2 2.2 0 1 1 0 4.4 2.2 2.2 0 0 1 0-4.4ZM3.3 9h3.8v12H3.3V9Zm6.1 0H13v1.6h.1A4 4 0 0 1 16.7 8.7c3.9 0 4.6 2.5 4.6 5.7V21h-3.8v-5.9c0-1.4 0-3.2-2-3.2s-2.3 1.5-2.3 3.1V21H9.4V9Z"],
  },
  {
    href: SOCIAL_LINKS.resume,
    label: "Resume",
    text: "Resume",
    external: true,
    outline: true,
    paths: [
      "M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Z",
      "M14 3v5h5M9 13h6M9 17h4",
    ],
  },
]
