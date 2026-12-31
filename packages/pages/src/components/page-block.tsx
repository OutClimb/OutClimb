import type { PageBlock as PageBlockData } from '@/types/page'
import { RichText } from './rich-text'

export function PageBlock({ block }: { block: PageBlockData }) {
  switch (block.type) {
    case 'rich_text':
      return <RichText markdown={block.options.body ?? ''} />
    default:
      return null
  }
}
