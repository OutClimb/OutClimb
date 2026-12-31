import type { PageBlock, PageLayout, PageSection } from '@/types/page'

type LayoutDefinition = {
  columnCount: number
  hasHeader: boolean
  columnsClassName: string
}

const EVEN_TWO_COLUMNS = 'md:grid-cols-2'
const NARROW_LEFT_COLUMNS = 'md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]'
const NARROW_RIGHT_COLUMNS = 'md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]'
const THREE_COLUMNS = 'md:grid-cols-3'
const FOUR_COLUMNS = 'md:grid-cols-2 lg:grid-cols-4'
const STACKED_FIRST = 'max-md:order-first'
const COLUMN_COUNT_WITH_IMAGE_ON_TOP = 2

const LAYOUT_DEFINITIONS: Record<PageLayout, LayoutDefinition> = {
  one_column: { columnCount: 1, hasHeader: false, columnsClassName: '' },
  two_column_even: { columnCount: 2, hasHeader: false, columnsClassName: EVEN_TWO_COLUMNS },
  two_column_even_with_header: { columnCount: 2, hasHeader: true, columnsClassName: EVEN_TWO_COLUMNS },
  two_column_narrow_left: { columnCount: 2, hasHeader: false, columnsClassName: NARROW_LEFT_COLUMNS },
  two_column_narrow_left_with_header: { columnCount: 2, hasHeader: true, columnsClassName: NARROW_LEFT_COLUMNS },
  two_column_narrow_right: { columnCount: 2, hasHeader: false, columnsClassName: NARROW_RIGHT_COLUMNS },
  two_column_narrow_right_with_header: { columnCount: 2, hasHeader: true, columnsClassName: NARROW_RIGHT_COLUMNS },
  three_column: { columnCount: 3, hasHeader: false, columnsClassName: THREE_COLUMNS },
  three_column_with_header: { columnCount: 3, hasHeader: true, columnsClassName: THREE_COLUMNS },
  four_column: { columnCount: 4, hasHeader: false, columnsClassName: FOUR_COLUMNS },
  four_column_with_header: { columnCount: 4, hasHeader: true, columnsClassName: FOUR_COLUMNS },
}

export type ArrangedSection = {
  hasHeader: boolean
  headerBlock: PageBlock | undefined
  columnBlocks: Array<PageBlock | undefined>
  columnsClassName: string
}

// In layouts with a header, the first column index belongs to the header.
export function arrangeSection({ layout, blocks }: PageSection): ArrangedSection {
  const { columnCount, hasHeader, columnsClassName } = LAYOUT_DEFINITIONS[layout]
  const findBlock = (columnIndex: number) => blocks.find((block) => block.columnIndex === columnIndex)
  const firstColumnIndex = hasHeader ? 1 : 0

  return {
    hasHeader,
    headerBlock: hasHeader ? findBlock(0) : undefined,
    columnBlocks: Array.from({ length: columnCount }, (_, position) => findBlock(firstColumnIndex + position)),
    columnsClassName,
  }
}

// Only reorders the stacked view, so side by side columns stay where they were placed.
export function getStackOrderClassName(block: PageBlock | undefined, columnCount: number): string {
  const isImageOnTop = columnCount === COLUMN_COUNT_WITH_IMAGE_ON_TOP && block?.type === 'image'

  return isImageOnTop ? STACKED_FIRST : ''
}

export function findHeroBlock({ layout, blocks }: PageSection): PageBlock | undefined {
  if (layout !== 'one_column') return undefined

  return blocks.find((block) => block.type === 'hero')
}
