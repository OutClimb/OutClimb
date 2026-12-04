'use client'

import { useState } from 'react'
import { createFileRoute, type ErrorComponentProps } from '@tanstack/react-router'
import { GENERIC_ERROR_MESSAGE } from '@/api/client'
import { fetchUpcomingEvents } from '@/api/events'
import { AreaFilter } from '@/components/area-filter'
import { EventMonthGroup } from '@/components/event-month-group'
import { EventsHero } from '@/components/events-hero'
import { EventsSidebar } from '@/components/events-sidebar'
import { filterEventsByArea, formatUpcomingMeetupCount, groupEventsByMonth, type Area } from '@/lib/event-list'

const PAGE_TITLE = 'Events — OutClimb - Queer Climbing'
const STATUS_MESSAGE_CLASS = 'rounded-xl border border-line bg-white p-6 text-ink-soft shadow-card'

export const Route = createFileRoute('/')({
  component: EventListPage,
  loader: fetchUpcomingEvents,
  pendingComponent: EventListPending,
  errorComponent: EventListError,
  head: () => ({ meta: [{ title: PAGE_TITLE }] }),
})

function EventListPending() {
  return (
    <>
      <EventsHero />
      <p className={STATUS_MESSAGE_CLASS}>Loading upcoming meetups…</p>
    </>
  )
}

function EventListError({ error }: ErrorComponentProps) {
  const errorMessage = error instanceof Error ? error.message : GENERIC_ERROR_MESSAGE

  return (
    <>
      <EventsHero />
      <p role="alert" className={STATUS_MESSAGE_CLASS}>
        {errorMessage}
      </p>
    </>
  )
}

function EventListPage() {
  const upcomingEvents = Route.useLoaderData()
  const [selectedArea, setSelectedArea] = useState<Area>('all')

  const visibleEvents = filterEventsByArea(upcomingEvents, selectedArea)
  const monthGroups = groupEventsByMonth(visibleEvents)
  const nextUpEventId = visibleEvents[0]?.id

  return (
    <>
      <EventsHero />

      <section className="flex flex-wrap items-center justify-between gap-4 pb-6">
        <AreaFilter selectedArea={selectedArea} onSelectArea={setSelectedArea} />
        <span className="text-sm text-ink-muted">{formatUpcomingMeetupCount(visibleEvents.length)}</span>
      </section>

      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="flex flex-col gap-9">
          {monthGroups.length > 0 ? (
            monthGroups.map((group) => (
              <EventMonthGroup key={group.label} group={group} nextUpEventId={nextUpEventId} />
            ))
          ) : (
            <p className={STATUS_MESSAGE_CLASS}>No upcoming meetups here yet. Check back soon!</p>
          )}
        </div>
        <EventsSidebar />
      </div>
    </>
  )
}
