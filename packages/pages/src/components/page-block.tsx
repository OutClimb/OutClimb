import type { PageBlock as PageBlockData } from '@/types/page'
import { ImageBlock } from './image-block'
import { RichText } from './rich-text'

export function PageBlock({ block }: { block: PageBlockData }) {
  switch (block.type) {
    case 'rich_text':
      return <RichText markdown={block.options.body ?? ''} />
    case 'image':
      return block.image && <ImageBlock image={block.image} altText={block.options.altText ?? ''} />
    default:
      return null
  }
}
