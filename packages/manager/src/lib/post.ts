import type { Post } from '@/types/post'

export type PostStatus = 'draft' | 'scheduled' | 'published'

export const POST_STATUS_LABELS: Record<PostStatus, string> = {
  draft: 'Draft',
  scheduled: 'Scheduled',
  published: 'Published',
}

export function getPostStatus(post: Pick<Post, 'publishedAt'>, now: Date): PostStatus {
  if (post.publishedAt === null) return 'draft'
  return new Date(post.publishedAt).getTime() > now.getTime() ? 'scheduled' : 'published'
}
