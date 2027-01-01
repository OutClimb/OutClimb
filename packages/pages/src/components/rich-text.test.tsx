import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { RichText } from '@/components/rich-text'

const renderMarkdown = (markdown: string) => renderToStaticMarkup(<RichText markdown={markdown} />)

describe('RichText', () => {
  it('renders a button link', () => {
    const html = renderMarkdown(':button[Join us]{href="https://example.test" variant="secondary"}')

    expect(html).toContain('href="https://example.test"')
    expect(html).toContain('data-button-variant="secondary"')
    expect(html).toContain('>Join us</a>')
  })

  it('leaves text that only looks like a directive alone', () => {
    expect(renderMarkdown('Doors open at 6:pm, ratio 1:a')).toContain('Doors open at 6:pm, ratio 1:a')
  })

  it('aligns the blocks inside an alignment container', () => {
    const html = renderMarkdown(':::center\n## Title\n\n:button[Join]{href="https://example.test"}\n:::')

    expect(html).toMatch(/<h2[^>]*data-text-align="center"/)
    expect(html).toMatch(/<p[^>]*data-text-align="center"[^>]*><a/)
    expect(html).not.toContain(':::')
  })

  it('keeps phone links', () => {
    expect(renderMarkdown('[Call](tel:+15555550100)')).toContain('href="tel:+15555550100"')
  })

  it('renders underline and tables written by the editor', () => {
    expect(renderMarkdown('<u>shoes</u>')).toMatch(/<u[^>]*>shoes<\/u>/)
    expect(renderMarkdown('| a |\n| - |\n| b |')).toContain('<table')
  })

  it('strips scripts, event handlers, and javascript links', () => {
    const html = renderMarkdown(
      '<script>alert(1)</script>\n\n<img src="x" onerror="alert(1)">\n\n:button[x]{href="javascript:alert(1)"}',
    )

    expect(html).not.toContain('<script')
    expect(html).not.toContain('onerror')
    expect(html).not.toContain('javascript:')
  })
})
