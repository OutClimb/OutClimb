import { EVENTS_URL } from '@outclimb/site/site-links'
import { fetchUpcomingEvents } from '@/api/events'
import { useLoadedList, type LoadedList } from '@/hooks/use-loaded-list'
import type { PublicEvent } from '@/types/event'
import { EventCard } from './event-card'
import { ListBlockHeader } from './list-block-header'

const LOADING_MESSAGE = 'Loading events…'
const NO_EVENTS_MESSAGE = 'No upcoming events right now. Check back soon!'

type UpcomingEventsProps = {
  count: number
  title?: string
  subtitle?: string
}

type UpcomingEventsListProps = LoadedList<PublicEvent> & Omit<UpcomingEventsProps, 'count'>

export function UpcomingEvents({ count, title, subtitle }: UpcomingEventsProps) {
  const list = useLoadedList(fetchUpcomingEvents, count)

  return <UpcomingEventsList {...list} title={title} subtitle={subtitle} />
}

export function UpcomingEventsList({ items, title, subtitle, errorMessage }: UpcomingEventsListProps) {
  return (
    <div className="@container flex flex-col gap-5">
      <ListBlockHeader title={title} subtitle={subtitle} linkUrl={EVENTS_URL} linkLabel="View all events" />
      <EventListBody items={items} errorMessage={errorMessage} />
    </div>
  )
}

function EventListBody({ items, errorMessage }: LoadedList<PublicEvent>) {
  if (errorMessage || !items?.length) {
    const message = errorMessage ?? (items ? NO_EVENTS_MESSAGE : LOADING_MESSAGE)

    return (
      <p role="status" className="text-(--section-text)">
        {message}
      </p>
    )
  }

  return (
    <ul className="flex flex-col gap-3">
      {items.map((event, index) => (
        <li key={event.id}>
          <EventCard event={event} isNextUp={index === 0} />
        </li>
      ))}
    </ul>
  )
}
