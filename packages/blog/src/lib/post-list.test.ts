import { describe, expect, it } from 'vitest'
import type { PublicPost } from '@/types/post'
import { findTagLabel } from '@/lib/post-list'

const buildPost = (overrides: Partial<PublicPost>): PublicPost => ({
  id: 1,
  title: 'Meetup',
  slug: 'meetup',
  authoredBy: null,
  publishedAt: '2026-12-01T00:00:00Z',
  featuredImage: { assetId: 1, url: '', highResAssetId: null, highResUrl: '', altText: '' },
  excerpt: '',
  body: '',
  tags: [],
  links: [],
  ...overrides,
})

describe('findTagLabel', () => {
  it('uses the casing from the post data', () => {
    expect(findTagLabel([buildPost({ tags: ['Beginner Friendly'] })], 'beginner friendly')).toBe('Beginner Friendly')
  })

  it('falls back to the requested tag when no post has it', () => {
    expect(findTagLabel([], 'lead')).toBe('lead')
  })
})
