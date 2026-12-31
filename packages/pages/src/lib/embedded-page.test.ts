import { afterEach, describe, expect, it, vi } from 'vitest'
import { takeEmbeddedPage } from '@/lib/embedded-page'

const stubPageDataScript = (textContent: string) => {
  let script: { textContent: string; remove: () => void } | null = {
    textContent,
    remove: () => {
      script = null
    },
  }
  vi.stubGlobal('document', { getElementById: () => script })
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('takeEmbeddedPage', () => {
  it('returns the embedded page only once', () => {
    stubPageDataScript('{"slug":"about-us"}')

    expect(takeEmbeddedPage('about-us')).toEqual({ slug: 'about-us' })
    expect(takeEmbeddedPage('about-us')).toBeNull()
  })

  it('ignores surrounding slashes', () => {
    stubPageDataScript('{"slug":"about-us"}')
    expect(takeEmbeddedPage('about-us/')).toEqual({ slug: 'about-us' })
  })

  it('discards a page for another slug', () => {
    stubPageDataScript('{"slug":"about-us"}')

    expect(takeEmbeddedPage('contact')).toBeNull()
    expect(takeEmbeddedPage('about-us')).toBeNull()
  })

  it('ignores unreadable data', () => {
    stubPageDataScript('not json')
    expect(takeEmbeddedPage('about-us')).toBeNull()
  })
})
