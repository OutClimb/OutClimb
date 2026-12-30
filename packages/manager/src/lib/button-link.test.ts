import { describe, expect, it } from 'vitest'
import { createButtonLinkDirective, isButtonLinkComplete, readButtonLink, type TextDirective } from '@/lib/button-link'

describe('readButtonLink', () => {
  it('reads label, href and variant from a directive', () => {
    const directive = createButtonLinkDirective({ label: 'Donate', href: '/donate', variant: 'secondary' })

    expect(readButtonLink(directive)).toEqual({ label: 'Donate', href: '/donate', variant: 'secondary' })
  })

  it('joins formatted label text', () => {
    const directive: TextDirective = {
      type: 'textDirective',
      name: 'button',
      attributes: { href: '/donate', variant: 'primary' },
      children: [
        { type: 'text', value: 'Donate ' },
        { type: 'strong', children: [{ type: 'text', value: 'now' }] },
      ],
    }

    expect(readButtonLink(directive).label).toBe('Donate now')
  })

  it('falls back to primary for a missing or unknown variant', () => {
    const directive: TextDirective = {
      type: 'textDirective',
      name: 'button',
      attributes: { href: '/donate', variant: 'tertiary' },
      children: [{ type: 'text', value: 'Donate' }],
    }

    expect(readButtonLink(directive).variant).toBe('primary')
    expect(readButtonLink({ ...directive, attributes: null }).variant).toBe('primary')
  })
})

describe('isButtonLinkComplete', () => {
  it('requires a label and an href', () => {
    expect(isButtonLinkComplete({ label: 'Donate', href: '/donate', variant: 'primary' })).toBe(true)
    expect(isButtonLinkComplete({ label: ' ', href: '/donate', variant: 'primary' })).toBe(false)
    expect(isButtonLinkComplete({ label: 'Donate', href: '', variant: 'primary' })).toBe(false)
  })
})
