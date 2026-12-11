import type { NewsletterSignupRequest } from '@/types/newsletter'
import { apiPost } from './client'

export async function subscribeToNewsletter(body: NewsletterSignupRequest): Promise<void> {
  await apiPost<unknown>('/api/v1/newsletter', body)
}
