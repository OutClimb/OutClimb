import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { EventMarkdown } from '@/components/event-markdown'

function renderMarkdown(markdown: string): string {
  return renderToStaticMarkup(<EventMarkdown markdown={markdown} />)
}

describe('EventMarkdown', () => {
  it('renders underline written by the editor as inline HTML', () => {
    expect(renderMarkdown('Bring <u>shoes</u> please')).toMatch(/<u[^>]*>shoes<\/u>/)
  })

  it('renders checklists as disabled checkboxes', () => {
    const html = renderMarkdown('* [x] Sign waiver\n* [ ] Bring water')
    expect(html.match(/<input[^>]*type="checkbox"[^>]*>/g)).toHaveLength(2)
    expect(html).toMatch(/<input[^>]*checked=""[^>]*disabled=""|<input[^>]*disabled=""[^>]*checked=""/)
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
