import type { PublicPost } from '@/types/post'

function normalizeTag(tag: string): string {
  return tag.trim().toLowerCase()
}

export function filterPostsByTag(posts: PublicPost[], tag: string): PublicPost[] {
  const normalizedTag = normalizeTag(tag)
  return posts.filter((post) => post.tags.some((postTag) => normalizeTag(postTag) === normalizedTag))
}

export function findTagLabel(posts: PublicPost[], tag: string): string {
  const normalizedTag = normalizeTag(tag)
  const matchingTag = posts.flatMap((post) => post.tags).find((postTag) => normalizeTag(postTag) === normalizedTag)
  return matchingTag ?? tag
}

function pluralizePost(count: number): string {
  return count === 1 ? 'post' : 'posts'
}

export function formatPostCount(count: number): string {
  return `${count} ${pluralizePost(count)}`
}
