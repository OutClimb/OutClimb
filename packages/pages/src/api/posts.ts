import type { PublicPost } from '@/types/post'
import { apiGet } from './client'

const POSTS_API_URL = '/api/v1/posts'

// The API lists published posts newest first.
export async function fetchLatestPosts(count: number): Promise<PublicPost[]> {
  const posts = await apiGet<PublicPost[]>(POSTS_API_URL)
  return posts.slice(0, count)
}
