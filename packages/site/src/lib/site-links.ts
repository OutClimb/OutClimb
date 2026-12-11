const SITE_URL = 'https://outclimb.gay'
export const DONATE_URL = 'https://donate.outclimb.gay'

export const NAVIGATION_LINKS = [
  { label: 'Events', href: `https://events.outclimb.gay` },
  { label: 'About Us', href: `${SITE_URL}/about-us` },
  { label: 'Community', href: `${SITE_URL}/community` },
  { label: 'Blog', href: `https://blog.outclimb.gay` },
  { label: 'Contact', href: `${SITE_URL}/contact` },
] as const

export type NavigationLabel = (typeof NAVIGATION_LINKS)[number]['label']

export const FOOTER_EXPLORE_LINKS = [...NAVIGATION_LINKS.slice(0, 4), { label: 'Donate', href: DONATE_URL }]

export const DISCORD_URL = 'https://discord.gg/tf76tqW8Ae'

export const FOOTER_SOCIAL_LINKS = [
  { label: 'Instagram', href: `https://www.instagram.com/outclimbmn` },
  { label: 'Discord', href: DISCORD_URL },
]

export const HOME_URL = SITE_URL
export const FINANCIAL_REPORT_URL = `https://blog.outclimb.gay/2025-financial-report`
export const PRIVACY_POLICY_URL = `${SITE_URL}/privacy-policy`
export const CONTACT_EMAIL = 'info@outclimb.gay'
export const CONTACT_PHONE = '(612) 440-9209'
export const CONTACT_PHONE_LINK = 'tel:+16124409209'
export const EIN = '33-2647713'
