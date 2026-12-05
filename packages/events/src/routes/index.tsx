'use client'

import { createFileRoute, type ErrorComponentProps } from '@tanstack/react-router'
import { GENERIC_ERROR_MESSAGE } from '@/api/client'
import { fetchUpcomingEvents } from '@/api/events'
import { EventsHero } from '@/components/events-hero'
import { UpcomingEventList } from '@/components/upcoming-event-list'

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

  return (
    <>
      <EventsHero />
      <UpcomingEventList upcomingEvents={upcomingEvents} />
    </>
  )
}
