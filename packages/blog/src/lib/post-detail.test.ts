import { describe, expect, it } from 'vitest'
import type { PublicPost } from '@/types/post'
import { formatPostDateLabel } from '@/lib/post-detail'

const buildPost = (overrides: Partial<PublicPost>): PublicPost => ({
  id: 1,
  title: 'Meetup',
  slug: 'meetup',
  authoredBy: null,
  publishedAt: '2026-12-12T00:00:00Z',
  featuredImage: null,
  excerpt: '',
  body: '',
  tags: [],
  links: [],
  ...overrides,
})

describe('post date formatting', () => {
  const post = buildPost({})

  it('formats dates in Central time, not UTC', () => {
    expect(formatPostDateLabel(post.publishedAt)).toBe('December 11, 2026')
  })
})
