import type { PublicPost } from '@/types/post'
import { filterPostsByTag, findTagLabel } from '@/lib/post-list'
import { apiGet } from './client'

const POSTS_URL = '/api/v1/posts'

export interface PostDetail {
  post: PublicPost
}

export interface TagPostList {
  tag: string
  posts: PublicPost[]
}

export function fetchPosts(): Promise<PublicPost[]> {
  return apiGet<PublicPost[]>(POSTS_URL)
}

export function fetchPostDetail(slug: string): Promise<PublicPost> {
  return apiGet<PublicPost>(`${POSTS_URL}/${encodeURI(slug)}`)
}

export async function fetchPostsForTag(tag: string): Promise<TagPostList> {
  const posts = await fetchPosts()
  const taggedPosts = filterPostsByTag(posts, tag)
  return { tag: findTagLabel(taggedPosts, tag), posts: taggedPosts }
}
