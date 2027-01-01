import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { HeaderBlock } from './header-block'

const IMAGE = { assetId: 1, url: '/wall.jpg', highResAssetId: null, highResUrl: '' }

describe('HeaderBlock', () => {
  it('renders the title, subtitle, markdown body and image', () => {
    const options = { title: 'About us', subtitle: 'Who we are', body: 'We **climb**.', altText: 'Climbing wall' }

    const markup = renderToStaticMarkup(<HeaderBlock image={IMAGE} options={options} />)

    expect(markup).toMatch(/<h1[^>]*>About us<\/h1>/)
    expect(markup).toContain('Who we are')
    expect(markup).toContain('>climb</strong>')
    expect(markup).toContain('src="/wall.jpg"')
    expect(markup).toContain('alt="Climbing wall"')
  })

  it('omits the subtitle and body when they are empty', () => {
    const markup = renderToStaticMarkup(
      <HeaderBlock image={IMAGE} options={{ title: 'About us', subtitle: '', body: '' }} />,
    )

    expect(markup).not.toContain('<span')
    expect(markup).not.toContain('<p')
  })
})
