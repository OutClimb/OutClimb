import type { GetNavigationResponse, Navigation, UpdateNavigationResponse } from '@/types/navigation'
import { apiFetch } from './client'

export async function fetchNavigation(token: string): Promise<GetNavigationResponse> {
  return apiFetch<GetNavigationResponse>(token, 'GET', '/api/v1/navigation')
}

export async function updateNavigation(token: string, navigation: Navigation): Promise<UpdateNavigationResponse> {
  return apiFetch<UpdateNavigationResponse>(token, 'PUT', '/api/v1/navigation', navigation)
}
