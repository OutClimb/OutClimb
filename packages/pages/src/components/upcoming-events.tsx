import { EVENTS_URL } from '@outclimb/site/site-links'
import { cn } from 'cn'
import { useEffect, useState } from 'react'
import { fetchUpcomingEvents } from '@/api/events'
import { BUTTON_LINK_CLASS, BUTTON_VARIANT_CLASSES } from '@/lib/button-classes'
import type { PublicEvent } from '@/types/event'
import { EventCard } from './event-card'

const LOADING_MESSAGE = 'Loading events…'
const NO_EVENTS_MESSAGE = 'No upcoming events right now. Check back soon!'

type EventListState = {
  events?: PublicEvent[]
  title?: string
  subtitle?: string
  errorMessage?: string
}

function useUpcomingEvents(count: number): EventListState {
  const [state, setState] = useState<EventListState>({})

  useEffect(() => {
    let isStale = false

    fetchUpcomingEvents(count).then(
      (events) => !isStale && setState({ events }),
      (error: Error) => !isStale && setState({ errorMessage: error.message }),
    )

    return () => {
      isStale = true
    }
  }, [count])

  return state
}

export function UpcomingEvents({ count, title, subtitle }: { count: number; subtitle?: string; title?: string }) {
  return <UpcomingEventsList {...useUpcomingEvents(count)} title={title} subtitle={subtitle} />
}

export function UpcomingEventsList({ events, title, subtitle, errorMessage }: EventListState) {
  return (
    <div className="@container flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl leading-[1.2] font-extrabold tracking-tight text-(--section-heading) md:text-3xl">
            {title}
          </h2>
          {subtitle && <p className="text-lg font-semibold text-(--section-link)">{subtitle}</p>}
        </div>
        <a href={EVENTS_URL} className={cn(BUTTON_LINK_CLASS, BUTTON_VARIANT_CLASSES.secondary)}>
          View all events
        </a>
      </div>
      <EventListBody events={events} errorMessage={errorMessage} />
    </div>
  )
}

function EventListBody({ events, errorMessage }: EventListState) {
  if (errorMessage || !events?.length) {
    const message = errorMessage ?? (events ? NO_EVENTS_MESSAGE : LOADING_MESSAGE)

    return (
      <p role="status" className="text-(--section-text)">
        {message}
      </p>
    )
  }

  return (
    <ul className="flex flex-col gap-3">
      {events.map((event, index) => (
        <li key={event.id}>
          <EventCard event={event} isNextUp={index === 0} />
        </li>
      ))}
    </ul>
  )
}
