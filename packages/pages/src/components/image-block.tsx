import type { PageBlock } from '@/types/page'

type ImageBlockProps = {
  image: NonNullable<PageBlock['image']>
  altText: string
}

export function ImageBlock({ image, altText }: ImageBlockProps) {
  return (
    <img
      src={image.url}
      srcSet={image.highResUrl ? `${image.url} 1x, ${image.highResUrl} 2x` : undefined}
      alt={altText}
      className="h-auto w-full rounded-2xl"
    />
  )
}
