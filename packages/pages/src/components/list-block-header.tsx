import { cn } from 'cn'
import { BUTTON_LINK_CLASS, BUTTON_VARIANT_CLASSES } from '@/lib/button-classes'

type ListBlockHeaderProps = {
  title?: string
  subtitle?: string
  linkUrl: string
  linkLabel: string
}

export function ListBlockHeader({ title, subtitle, linkUrl, linkLabel }: ListBlockHeaderProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 className="text-2xl leading-[1.2] font-extrabold tracking-tight text-(--section-heading) md:text-3xl">
          {title}
        </h2>
        {subtitle && <p className="text-lg font-semibold text-(--section-link)">{subtitle}</p>}
      </div>
      <a href={linkUrl} className={cn(BUTTON_LINK_CLASS, BUTTON_VARIANT_CLASSES.secondary)}>
        {linkLabel}
      </a>
    </div>
  )
}
