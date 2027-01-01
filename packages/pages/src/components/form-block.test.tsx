import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { FormCard } from './form-block'

describe('FormCard', () => {
  it('titles the form with its name', () => {
    const form = { id: 1, name: 'Ice Clinic', slug: 'ice', status: 'open' as const, fields: [] }

    const markup = renderToStaticMarkup(<FormCard form={form} />)

    expect(markup).toMatch(/<h2[^>]*>Ice Clinic<\/h2>/)
    expect(markup).toContain('<form')
  })

  it('reports loading and failures', () => {
    expect(renderToStaticMarkup(<FormCard />)).toContain('Loading…')
    expect(renderToStaticMarkup(<FormCard errorMessage="Too many requests." />)).toContain('Too many requests.')
  })
})
