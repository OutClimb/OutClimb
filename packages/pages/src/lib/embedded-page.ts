import type { Page } from '@/types/page'

const PAGE_DATA_SCRIPT_ID = 'page-data'
const SURROUNDING_SLASHES_PATTERN = /^\/+|\/+$/g

// The server embeds the page that was first requested. It is removed once read,
// so that later visits request the latest version.
export function takeEmbeddedPage(slug: string): Page | null {
  const script = document.getElementById(PAGE_DATA_SCRIPT_ID)
  if (!script) return null

  script.remove()
  const page = parsePage(script.textContent)

  return page?.slug === slug.replace(SURROUNDING_SLASHES_PATTERN, '') ? page : null
}

function parsePage(json: string | null): Page | null {
  if (!json) return null

  try {
    return JSON.parse(json) as Page
  } catch {
    return null
  }
}
