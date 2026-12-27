import { BLOG_URL, CONTACT_EMAIL, DISCORD_URL, DONATE_URL, EVENTS_URL, HOME_URL } from './site-links'

const NAVIGATION_SCRIPT_ID = 'site-navigation'

export type NavigationLink = {
  label: string
  url: string
}

export type Navigation = {
  header: Array<NavigationLink>
  explore: Array<NavigationLink>
  contact: Array<NavigationLink>
  social: Array<NavigationLink>
  footer: Array<NavigationLink>
}

const DEFAULT_PAGE_LINKS: Array<NavigationLink> = [
  { label: 'Events', url: EVENTS_URL },
  { label: 'About Us', url: `${HOME_URL}/about-us` },
  { label: 'Community', url: `${HOME_URL}/community` },
  { label: 'Blog', url: BLOG_URL },
]

export const DEFAULT_NAVIGATION: Navigation = {
  header: [...DEFAULT_PAGE_LINKS, { label: 'Contact', url: `${HOME_URL}/contact` }],
  explore: [...DEFAULT_PAGE_LINKS, { label: 'Donate', url: DONATE_URL }],
  contact: [
    { label: '(612) 440-9209', url: 'tel:+16124409209' },
    { label: CONTACT_EMAIL, url: `mailto:${CONTACT_EMAIL}` },
  ],
  social: [
    { label: 'Instagram', url: 'https://www.instagram.com/outclimbmn' },
    { label: 'Discord', url: DISCORD_URL },
  ],
  footer: [{ label: 'Privacy Policy', url: `${HOME_URL}/privacy-policy` }],
}

export function parseNavigation(json: string | null | undefined): Navigation {
  if (!json) return DEFAULT_NAVIGATION

  try {
    return JSON.parse(json) as Navigation
  } catch {
    return DEFAULT_NAVIGATION
  }
}

export function readNavigation(): Navigation {
  return parseNavigation(document.getElementById(NAVIGATION_SCRIPT_ID)?.textContent)
}

export function isSameUrl(url: string, otherUrl: string): boolean {
  const removeTrailingSlash = (value: string) => value.replace(/\/$/, '')
  return removeTrailingSlash(url) === removeTrailingSlash(otherUrl)
}
