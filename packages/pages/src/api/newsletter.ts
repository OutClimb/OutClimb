import type { NewsletterSignupRequest } from '@/types/newsletter'
import { apiPost } from './client'

const NEWSLETTER_API_URL = '/api/v1/newsletter'

export async function subscribeToNewsletter(signup: NewsletterSignupRequest): Promise<void> {
  await apiPost<unknown>(NEWSLETTER_API_URL, signup)
}
