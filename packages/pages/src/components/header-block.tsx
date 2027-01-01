import type { PageBlock } from '@/types/page'
import { RichText } from './rich-text'

type HeaderBlockProps = {
  image: NonNullable<PageBlock['image']>
  options: PageBlock['options']
}

export function HeaderBlock({ image, options }: HeaderBlockProps) {
  const { title, subtitle, body, altText = '' } = options

  return (
    <div className="grid items-start gap-5 md:gap-8 lg:grid-cols-2">
      <div className="flex min-w-0 flex-col gap-3.5">
        <h1 className="text-[1.875rem] leading-[1.15] font-extrabold tracking-tight text-(--section-heading) md:text-5xl lg:text-[3.2rem]">
          {title}
        </h1>
        {subtitle && <span className="text-lg font-semibold text-(--section-link)">{subtitle}</span>}
        {body && (
          <RichText markdown={body} className="max-w-[560px] text-lg leading-[1.6] text-(--section-lead) md:text-lg" />
        )}
      </div>
      <img
        src={image.url}
        srcSet={image.highResUrl ? `${image.url} 1x, ${image.highResUrl} 2x` : undefined}
        alt={altText}
        className="h-45 w-full rounded-2xl bg-tint object-cover md:h-60 lg:h-65"
      />
    </div>
  )
}
