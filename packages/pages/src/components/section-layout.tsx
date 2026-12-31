import { cn } from 'cn'
import { arrangeSection } from '@/lib/section-layout'
import type { PageSection } from '@/types/page'

export function SectionLayout({ section }: { section: PageSection }) {
  const { hasHeader, headerBlock, columnBlocks, columnsClassName } = arrangeSection(section)

  return (
    <div className="flex flex-col gap-8">
      {hasHeader && <div data-block-type={headerBlock?.type} className="empty:hidden" />}
      <div className={cn('grid gap-8 lg:gap-x-14', columnsClassName)}>
        {columnBlocks.map((block, position) => (
          <div key={position} data-block-type={block?.type} className="min-w-0 max-md:empty:hidden" />
        ))}
      </div>
    </div>
  )
}
