import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { PublicPost } from '@/types/post'
import { LatestPostsList } from './latest-posts'

const POST: PublicPost = {
  id: 1,
  title: 'Ice clinics',
  slug: 'ice-clinics',
  publishedAt: '2026-11-03T02:00:00Z',
  featuredImage: null,
  excerpt: 'Three festivals.',
}

describe('LatestPostsList', () => {
  it('renders a card linking to the post on the blog', () => {
    const markup = renderToStaticMarkup(<LatestPostsList items={[POST]} />)

    expect(markup).toContain('href="https://blog.outclimb.gay/ice-clinics"')
    expect(markup).toContain('Nov 2, 2026')
    expect(markup).toContain('Three festivals.')
  })

  it('uses a placeholder when a post has no image', () => {
    expect(renderToStaticMarkup(<LatestPostsList items={[POST]} />)).not.toContain('<img')
  })

  it('shows the featured image of a post', () => {
    const featuredImage = { url: '/ice.jpg', highResUrl: '', altText: 'Ice wall' }

    const markup = renderToStaticMarkup(<LatestPostsList items={[{ ...POST, featuredImage }]} />)

    expect(markup).toContain('src="/ice.jpg"')
    expect(markup).toContain('alt="Ice wall"')
  })

  it.each([
    [{}, 'Loading posts…'],
    [{ items: [] }, 'No posts yet.'],
    [{ errorMessage: 'Too many requests.' }, 'Too many requests.'],
  ])('explains an empty list given %j', (props, message) => {
    expect(renderToStaticMarkup(<LatestPostsList {...props} />)).toContain(message)
  })
})
