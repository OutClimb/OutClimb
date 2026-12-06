import { cn } from 'cn'
import type { EventFeaturedImage, PublicEvent } from '@/types/event'
import { formatEventDateLabel } from '@/lib/event-detail'

export function EventFeaturedImageBanner({ image, className }: { image: EventFeaturedImage; className?: string }) {
  return (
    <img
      src={image.url}
      srcSet={image.highResUrl ? `${image.url} 1x, ${image.highResUrl} 2x` : undefined}
      alt={image.altText}
      className={cn('h-55 w-full rounded-2xl bg-tint object-cover md:h-85 lg:h-105', className)}
    />
  )
}

export function EventDetailHeader({ event, className }: { event: PublicEvent; className?: string }) {
  return (
    <header className={cn('flex flex-col gap-4', className)}>
      <h1 className="text-[2rem] leading-[1.05] font-extrabold tracking-[-0.03em] text-ink md:text-[2.4rem] lg:text-[3.5rem]">
        {event.title}
      </h1>
      <time dateTime={event.startsAt} className="text-lg font-semibold text-brand">
        {formatEventDateLabel(event.startsAt)}
      </time>
      {event.tags.length > 0 && (
        <ul className="flex flex-wrap gap-1.5">
          {event.tags.map((tag) => (
            <li key={tag}>
              <a
                href={`/tag/${encodeURI(tag)}`}
                className="rounded-md border border-line px-2.5 py-1 text-[13px] font-medium text-ink-soft">
                {tag}
              </a>
            </li>
          ))}
        </ul>
      )}
    </header>
  )
}
