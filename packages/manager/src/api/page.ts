import type {
  CreatePageResponse,
  GetPageResponse,
  GetPagesResponse,
  PageRequest,
  UpdatePageResponse,
} from '@/types/page'
import { apiFetch } from './client'

export async function createPage(token: string, page: PageRequest): Promise<CreatePageResponse> {
  return apiFetch<CreatePageResponse>(token, 'POST', '/api/v1/page', page)
}

export async function fetchPage(token: string, id: number): Promise<GetPageResponse> {
  return apiFetch<GetPageResponse>(token, 'GET', `/api/v1/page/${id}`)
}

export async function fetchPages(token: string): Promise<GetPagesResponse> {
  return apiFetch<GetPagesResponse>(token, 'GET', '/api/v1/page')
}

export async function removePage(token: string, id: number): Promise<boolean> {
  await apiFetch(token, 'DELETE', `/api/v1/page/${id}`)
  return true
}

export async function updatePage(token: string, id: number, page: PageRequest): Promise<UpdatePageResponse> {
  return apiFetch<UpdatePageResponse>(token, 'PUT', `/api/v1/page/${id}`, page)
}
