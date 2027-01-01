import { describe, expect, it } from 'vitest'
import {
  buildPageRequest,
  createEmptyPageDraft,
  createEmptySection,
  draftFromPage,
  hasPageErrors,
  validatePageDraft,
  type BlockDraft,
  type PageDraft,
} from './page'
import type { Page } from '@/types/page'

const NOW = new Date('2026-06-15T12:00:00Z')
const CONTEXT = { isHomepage: false, otherPages: [], now: NOW }

function createDraft(changes: Partial<PageDraft> = {}): PageDraft {
  return { ...createEmptyPageDraft(), name: 'About', slug: 'about', ...changes }
}

function createSectionWithBlock(changes: Partial<BlockDraft>) {
  const section = createEmptySection()
  section.columns[0] = { ...section.columns[0], ...changes }
  return section
}

describe('validatePageDraft', () => {
  it('accepts a named draft with a valid slug', () => {
    expect(hasPageErrors(validatePageDraft(createDraft(), CONTEXT))).toBe(false)
  })

  it.each(['', 'About Us', 'blog', 'events/summer', 'a//b'])('rejects the slug "%s"', (slug) => {
    expect(validatePageDraft(createDraft({ slug }), CONTEXT).slug).not.toBe('')
  })

  it('rejects a slug used by another page', () => {
    const otherPages = [{ id: 2, name: 'Other', slug: 'about', publishedAt: null }]

    expect(validatePageDraft(createDraft(), { ...CONTEXT, otherPages }).slug).not.toBe('')
  })

  it('rejects a homepage scheduled for the future', () => {
    const draft = createDraft({ slug: '', publishMode: 'publish', publishedAt: '2026-07-01T00:00' })

    expect(validatePageDraft(draft, { ...CONTEXT, isHomepage: true }).publishedAt).not.toBe('')
  })

  it.each<Partial<BlockDraft>>([
    { type: 'rich_text' },
    { type: 'image' },
    { type: 'form' },
    { type: 'latest_posts', itemCount: '13' },
  ])('rejects the incomplete block %o', (block) => {
    const draft = createDraft({ sections: [createSectionWithBlock(block)] })

    expect(Object.keys(validatePageDraft(draft, CONTEXT).blocks)).toHaveLength(1)
  })
})

describe('buildPageRequest', () => {
  it('sends only the fields that belong to each block type', () => {
    const section = createSectionWithBlock({
      type: 'latest_posts',
      itemCount: '4',
      body: 'unused',
      title: 'Latest News',
      assetId: 1,
    })

    expect(buildPageRequest(createDraft({ sections: [section] })).sections[0].blocks).toEqual([
      {
        columnIndex: 0,
        type: 'latest_posts',
        assetId: null,
        highResAssetId: null,
        formId: null,
        options: { count: 4, title: 'Latest News', subtitle: '' },
      },
    ])
  })

  it('drops empty columns and columns hidden by the layout', () => {
    const section = createEmptySection()
    section.columns[1] = { ...section.columns[1], type: 'rich_text', body: 'Hidden' }

    expect(buildPageRequest(createDraft({ sections: [section] })).sections[0].blocks).toEqual([])
  })

  it('round trips a saved page', () => {
    const page: Page = {
      id: 1,
      name: 'About',
      slug: 'about',
      publishedAt: '2026-06-01T12:00:00.000Z',
      ogTitle: 'About us',
      ogDescription: 'Who we are',
      ogImage: { assetId: 5, url: '/assets/a.png', altText: 'Climbers' },
      sections: [
        {
          name: 'Sign up',
          theme: 'dark',
          layout: 'two_column_even',
          bottomDivider: 'wave',
          blocks: [{ columnIndex: 1, type: 'form', image: null, form: { id: 7, slug: 'join' }, options: {} }],
        },
      ],
    }

    expect(buildPageRequest(draftFromPage(page))).toEqual({
      name: 'About',
      slug: 'about',
      publishedAt: '2026-06-01T12:00:00.000Z',
      ogTitle: 'About us',
      ogDescription: 'Who we are',
      ogImageAssetId: 5,
      ogImageAltText: 'Climbers',
      sections: [
        {
          name: 'Sign up',
          theme: 'dark',
          layout: 'two_column_even',
          bottomDivider: 'wave',
          blocks: [{ columnIndex: 1, type: 'form', assetId: null, highResAssetId: null, formId: 7, options: {} }],
        },
      ],
    })
  })
})
