import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { NewsletterSignUp } from './newsletter-sign-up'

describe('NewsletterSignUp', () => {
  it('asks for a name and email, with a captcha', () => {
    const markup = renderToStaticMarkup(<NewsletterSignUp />)

    expect(markup).toContain('name="firstName"')
    expect(markup).toContain('name="lastName"')
    expect(markup).toContain('type="email"')
    expect(markup).toContain('<altcha-widget')
  })

  it('gives each block on a page its own field ids', () => {
    const markup = renderToStaticMarkup(
      <>
        <NewsletterSignUp />
        <NewsletterSignUp />
      </>,
    )
    const ids = [...markup.matchAll(/ id="([^"]+)"/g)].map((match) => match[1])

    expect(new Set(ids).size).toBe(ids.length)
  })
})
