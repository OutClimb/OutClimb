import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { PostMarkdown } from '@/components/post-markdown'

function renderMarkdown(markdown: string): string {
  return renderToStaticMarkup(<PostMarkdown markdown={markdown} />)
}

describe('PostMarkdown', () => {
  it('renders underline written by the editor as inline HTML', () => {
    expect(renderMarkdown('Bring <u>shoes</u> please')).toMatch(/<u[^>]*>shoes<\/u>/)
  })

  it('strips scripts, event handlers, and javascript links', () => {
    const html = renderMarkdown(
      '<script>alert(1)</script>\n\n<img src="x" onerror="alert(1)">\n\n[click](javascript:alert(1))',
    )
    expect(html).not.toContain('<script')
    expect(html).not.toContain('onerror')
    expect(html).not.toContain('javascript:')
  })
})
