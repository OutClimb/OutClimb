import { describe, expect, it } from 'vitest'
import { arrangeSection } from '@/lib/section-layout'
import type { PageBlock, PageLayout, PageSection } from '@/types/page'

const buildBlock = (columnIndex: number): PageBlock => ({
  columnIndex,
  type: 'rich_text',
  image: null,
  form: null,
  options: {},
})

const arrange = (layout: PageLayout, columnIndexes: Array<number>) => {
  const section: PageSection = {
    layout,
    blocks: columnIndexes.map(buildBlock),
    theme: 'light',
    bottomDivider: 'flat',
    name: '',
  }
  const { headerBlock, columnBlocks } = arrangeSection(section)

  return {
    header: headerBlock?.columnIndex,
    columns: columnBlocks.map((block) => block?.columnIndex),
  }
}

describe('arrangeSection', () => {
  it('keeps an empty column in place', () => {
    expect(arrange('three_column', [0, 2])).toEqual({ header: undefined, columns: [0, undefined, 2] })
  })

  it('treats the first column index as the header', () => {
    expect(arrange('two_column_even_with_header', [0, 1, 2])).toEqual({ header: 0, columns: [1, 2] })
  })

  it('does not move a column into an empty header', () => {
    expect(arrange('two_column_even_with_header', [2])).toEqual({ header: undefined, columns: [undefined, 2] })
  })
})
