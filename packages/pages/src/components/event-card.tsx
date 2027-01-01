import { EVENTS_URL } from '@outclimb/site/site-links'
import { cn } from 'cn'
import { Clock, MapPin } from 'lucide-react'
import { buildDirectionsUrl, formatEventDateParts, formatEventLocation, formatEventStartTime } from '@/lib/event-format'
import type { PublicEvent } from '@/types/event'

// Sizes follow the width of the list rather than the screen, so that the card also fits a narrow column.
const ACTION_LINK_CLASS =
  'flex h-10 items-center justify-center rounded-md border px-[18px] text-sm font-medium text-ink'
const META_ITEM_CLASS = 'flex items-center gap-1.5'
const META_ICON_CLASS = 'size-[15px] shrink-0'

function EventDateBadge({ startsAt, isNextUp }: { startsAt: string; isNextUp: boolean }) {
  const { weekday, day, month } = formatEventDateParts(startsAt)

  return (
    <div
      className={cn(
        'flex h-15.5 w-14 shrink-0 flex-col items-center justify-center rounded-[10px] @2xl:h-19 @2xl:w-18',
        isNextUp ? 'bg-brand text-white' : 'bg-chip text-ink',
      )}>
      <span className="text-xs font-semibold tracking-[0.06em]">{weekday}</span>
      <span className="text-[22px] leading-[1.05] font-extrabold @2xl:text-[28px]">{day}</span>
      <span className="text-[11px] font-semibold tracking-[0.06em]">{month}</span>
    </div>
  )
}

export function EventCard({ event, isNextUp }: { event: PublicEvent; isNextUp: boolean }) {
  const eventUrl = `${EVENTS_URL}/${event.slug}`

  return (
    <article
      className={cn(
        'flex flex-wrap items-start gap-x-3.5 gap-y-3 rounded-xl bg-white p-4 shadow-card @2xl:items-center @2xl:gap-x-6 @2xl:gap-y-4 @2xl:px-6 @2xl:py-5',
        isNextUp ? 'border-2 border-highlight' : 'border border-line',
      )}>
      <EventDateBadge startsAt={event.startsAt} isNextUp={isNextUp} />

      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-lg leading-[1.3] font-semibold text-ink">
            <a href={eventUrl} className="hover:underline focus:underline">
              {event.title}
            </a>
          </h3>
          {isNextUp && <span className="rounded-md bg-ink px-2 py-0.5 text-xs font-semibold text-white">Next up</span>}
        </div>

        <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink-muted">
          <span className={META_ITEM_CLASS}>
            <MapPin aria-hidden="true" className={META_ICON_CLASS} />
            {formatEventLocation(event)}
          </span>
          <span className={META_ITEM_CLASS}>
            <Clock aria-hidden="true" className={META_ICON_CLASS} />
            <time dateTime={event.startsAt}>{formatEventStartTime(event.startsAt)}</time>
          </span>
        </div>

        {event.tags.length > 0 && (
          <ul className="mt-0.5 flex flex-wrap gap-1.5">
            {event.tags.map((tag) => (
              <li key={tag}>
                <a
                  href={`${EVENTS_URL}/tag/${encodeURI(tag)}`}
                  className="rounded-md border border-line bg-chip px-[9px] py-[3px] text-xs font-medium text-ink-soft">
                  {tag}
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="grid w-full grid-cols-2 gap-2 @2xl:flex @2xl:w-auto">
        <a
          href={buildDirectionsUrl(event)}
          target="_blank"
          rel="noreferrer"
          aria-label={`Directions to ${event.locationName}`}
          className={cn(ACTION_LINK_CLASS, 'border-line hover:bg-track @2xl:border-transparent')}>
          Directions
        </a>
        <a
          href={eventUrl}
          aria-label={`Details for ${event.title}`}
          className={cn(ACTION_LINK_CLASS, 'border-line bg-white shadow-control hover:bg-track')}>
          Details
        </a>
      </div>
    </article>
  )
}
