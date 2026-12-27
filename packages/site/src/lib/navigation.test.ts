import { describe, expect, it } from 'vitest'
import { DEFAULT_NAVIGATION, isSameUrl, parseNavigation } from './navigation'

describe('parseNavigation', () => {
  it('returns the injected navigation', () => {
    const navigation = { header: [{ label: 'Events', url: 'https://example.test' }], explore: [], social: [] }

    expect(parseNavigation(JSON.stringify(navigation))).toEqual(navigation)
  })

  it('falls back to the default navigation when nothing usable was injected', () => {
    expect(parseNavigation(undefined)).toBe(DEFAULT_NAVIGATION)
    expect(parseNavigation('not json')).toBe(DEFAULT_NAVIGATION)
  })
})

describe('isSameUrl', () => {
  it('ignores a trailing slash', () => {
    expect(isSameUrl('https://blog.example.test/', 'https://blog.example.test')).toBe(true)
    expect(isSameUrl('https://blog.example.test/post', 'https://blog.example.test')).toBe(false)
  })
})
