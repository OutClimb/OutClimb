import { cn } from 'cn'
import { arrangeSection, getStackOrderClassName } from '@/lib/section-layout'
import type { PageSection } from '@/types/page'
import { PageBlock } from './page-block'

export function SectionLayout({ section }: { section: PageSection }) {
  const { hasHeader, headerBlock, columnBlocks, columnsClassName } = arrangeSection(section)

  return (
    <div className="flex flex-col gap-8">
      {hasHeader && <div className="empty:hidden">{headerBlock && <PageBlock block={headerBlock} />}</div>}
      <div className={cn('grid gap-8 lg:gap-x-14', columnsClassName)}>
        {columnBlocks.map((block, position) => (
          <div
            key={position}
            className={cn('min-w-0 max-md:empty:hidden', getStackOrderClassName(block, columnBlocks.length))}>
            {block && <PageBlock block={block} />}
          </div>
        ))}
      </div>
    </div>
  )
}
