import { cn } from 'cn'
import { ArrowUpRight, Calendar, MapPin, type LucideIcon } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import type { EventLink, PublicEvent } from '@/types/event'
import { buildDirectionsUrl, parseCoordinates } from '@/lib/event-list'
import {
  buildGoogleCalendarUrl,
  buildIcsDataUrl,
  formatCityStateZip,
  formatEventFullDate,
  formatEventTimeRange,
} from '@/lib/event-detail'

const SECTION_DIVIDER_CLASS = 'border-t border-divider'
const TEXT_LINK_CLASS = 'font-medium text-brand hover:underline'

interface DetailRowProps {
  icon: LucideIcon
  iconClassName: string
  title: string
  children: ReactNode
}

function DetailRow({ icon: Icon, iconClassName, title, children }: DetailRowProps) {
  return (
    <div className="flex items-start gap-3.5">
      <span className={cn('flex size-10 shrink-0 items-center justify-center rounded-[10px]', iconClassName)}>
        <Icon aria-hidden="true" className="size-5" />
      </span>
      <div className="flex min-w-0 flex-col gap-0.5">
        <strong className="leading-[1.45] font-semibold text-ink">{title}</strong>
        {children}
      </div>
    </div>
  )
}

function EventActionLinks({ links }: { links: EventLink[] }) {
  return (
    <div className={cn(SECTION_DIVIDER_CLASS, 'flex flex-col gap-2.5 pt-5')}>
      {links.map((link) => (
        <a
          key={link.url}
          href={link.url}
          target="_blank"
          rel="noreferrer"
          className="flex h-11 items-center justify-center gap-2 rounded-md border border-line bg-white px-[18px] text-sm font-medium text-ink shadow-control hover:bg-track">
          {link.label}
          <ArrowUpRight aria-hidden="true" className="size-4 shrink-0" />
        </a>
      ))}
    </div>
  )
}

function AddToCalendarLinks({ event }: { event: PublicEvent }) {
  const eventPageUrl = `${window.location.origin}/${event.slug}`
  const [calendarStampedAt] = useState(() => new Date())

  return (
    <div
      className={cn(
        SECTION_DIVIDER_CLASS,
        'flex flex-wrap items-center gap-x-3 gap-y-1 pt-4 text-[13px] text-ink-muted',
      )}>
      <span>Add to calendar:</span>
      <a
        href={buildGoogleCalendarUrl(event, eventPageUrl)}
        target="_blank"
        rel="noreferrer"
        className={TEXT_LINK_CLASS}>
        Google
      </a>
      <a
        href={buildIcsDataUrl(event, eventPageUrl, calendarStampedAt)}
        download={`${event.slug}.ics`}
        className={TEXT_LINK_CLASS}>
        Apple / Outlook (.ics)
      </a>
    </div>
  )
}

export function EventDetailsCard({ event, className }: { event: PublicEvent; className?: string }) {
  return (
    <aside
      className={cn('flex flex-col gap-5 rounded-xl border border-line bg-white p-5 shadow-panel md:p-6', className)}>
      <DetailRow icon={Calendar} iconClassName="bg-brand text-white" title={formatEventFullDate(event.startsAt)}>
        <span className="text-sm text-ink-muted">{formatEventTimeRange(event.startsAt, event.endsAt)}</span>
      </DetailRow>

      <DetailRow icon={MapPin} iconClassName="bg-chip text-brand" title={event.locationName}>
        <address className="text-sm leading-normal text-ink-muted not-italic">
          {parseCoordinates(event.address) ?? (
            <>
              {event.address}
              <br />
              {formatCityStateZip(event)}
            </>
          )}
        </address>
        <a
          href={buildDirectionsUrl(event)}
          target="_blank"
          rel="noreferrer"
          className="mt-1 text-sm font-semibold text-brand hover:underline">
          Get directions →
        </a>
      </DetailRow>

      {event.links.length > 0 && <EventActionLinks links={event.links} />}

      <AddToCalendarLinks event={event} />
    </aside>
  )
}
