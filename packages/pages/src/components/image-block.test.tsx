import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { ImageBlock } from './image-block'

const IMAGE = { assetId: 1, url: '/wall.jpg', highResAssetId: null, highResUrl: '' }

describe('ImageBlock', () => {
  it('renders the image with its alt text and rounded corners', () => {
    const markup = renderToStaticMarkup(<ImageBlock image={IMAGE} altText="Climbing wall" />)

    expect(markup).toContain('src="/wall.jpg"')
    expect(markup).toContain('alt="Climbing wall"')
    expect(markup).toContain('rounded-2xl')
    expect(markup).not.toContain('srcSet')
  })

  it('offers the high resolution image to dense screens', () => {
    const image = { ...IMAGE, highResAssetId: 2, highResUrl: '/wall@2x.jpg' }

    const markup = renderToStaticMarkup(<ImageBlock image={image} altText="" />)

    expect(markup).toContain('srcSet="/wall.jpg 1x, /wall@2x.jpg 2x"')
  })
})
