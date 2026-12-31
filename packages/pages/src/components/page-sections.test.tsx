import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { PageSections } from '@/components/page-sections'
import type { PageBottomDivider, PageSection, PageTheme } from '@/types/page'

const buildSection = (theme: PageTheme, bottomDivider: PageBottomDivider): PageSection => ({
  theme,
  bottomDivider,
  layout: 'one_column',
  blocks: [],
  name: '',
})

const renderSections = (sections: Array<PageSection>) => renderToStaticMarkup(<PageSections sections={sections} />)

describe('PageSections', () => {
  it('colours a section by its theme', () => {
    expect(renderSections([buildSection('primary', 'flat')])).toContain('bg-brand section-on-color text-white')
  })

  it('omits the wave from a flat section', () => {
    expect(renderSections([buildSection('dark', 'flat')])).not.toContain('<svg')
  })

  it('waves into the colour of the following section', () => {
    const markup = renderSections([buildSection('dark', 'wave'), buildSection('primary', 'flat')])

    expect(markup).toContain('<div class="bg-brand"><svg')
    expect(markup).toContain('fill-neutral-800')
  })

  it('drops the wave from the final section so it meets the footer wave', () => {
    expect(renderSections([buildSection('dark', 'wave')])).not.toContain('<svg')
  })

  it('carries the colour of the final section behind the footer wave', () => {
    expect(renderSections([buildSection('dark', 'wave')])).toContain('md:h-20 bg-neutral-800')
  })

  it('puts a hero image behind the title, with the wave over the image', () => {
    const image = { assetId: 1, url: '/wall.jpg', highResAssetId: null, highResUrl: '' }
    const hero: PageSection = {
      ...buildSection('dark', 'wave'),
      blocks: [{ columnIndex: 0, type: 'hero', image, form: null, options: { title: 'Climb with us' } }],
    }

    const markup = renderSections([hero, buildSection('primary', 'flat')])

    expect(markup).toContain('src="/wall.jpg"')
    expect(markup).toContain('Climb with us<svg')
    expect(markup).toContain('fill-brand')
  })
})
