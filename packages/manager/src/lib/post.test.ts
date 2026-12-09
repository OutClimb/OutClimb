import { describe, expect, it } from 'vitest'
import { getPostStatus } from './post'

const NOW = new Date('2026-06-15T12:00:00Z')

describe('getPostStatus', () => {
  it('treats a post without a publish date as a draft', () => {
    expect(getPostStatus({ publishedAt: null }, NOW)).toBe('draft')
  })

  it('treats a post with a future publish date as scheduled', () => {
    expect(getPostStatus({ publishedAt: '2026-06-15T12:00:01Z' }, NOW)).toBe('scheduled')
  })

  it('treats a post published at or before now as published', () => {
    expect(getPostStatus({ publishedAt: '2026-06-15T12:00:00Z' }, NOW)).toBe('published')
    expect(getPostStatus({ publishedAt: '2025-01-01T00:00:00Z' }, NOW)).toBe('published')
  })
})
