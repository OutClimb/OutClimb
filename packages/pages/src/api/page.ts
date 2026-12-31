import type { Page } from '@/types/page'
import { apiGet } from './client'

const PAGES_URL = '/api/v1/pages'

export async function fetchPage(slug: string): Promise<Page> {
  const query = new URLSearchParams({ slug })
  return apiGet<Page>(`${PAGES_URL}?${query}`)
}
