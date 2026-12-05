'use client'

import { ArrowLeft } from 'lucide-react'
import { createFileRoute, Link, type ErrorComponentProps } from '@tanstack/react-router'
import { GENERIC_ERROR_MESSAGE } from '@/api/client'
import { fetchUpcomingEventsForTag } from '@/api/events'
import { EventsHero } from '@/components/events-hero'
import { UpcomingEventList } from '@/components/upcoming-event-list'

const PAGE_TITLE_SUFFIX = 'OutClimb - Queer Climbing'
const STATUS_MESSAGE_CLASS = 'rounded-xl border border-line bg-white p-6 text-ink-soft shadow-card'

export const Route = createFileRoute('/tag/$name')({
  component: TagEventListPage,
  loader: ({ params }) => fetchUpcomingEventsForTag(params.name),
  pendingComponent: TagEventListPending,
  errorComponent: TagEventListError,
  head: ({ loaderData, params }) => ({
    meta: [{ title: `${loaderData?.tag ?? params.name} Events — ${PAGE_TITLE_SUFFIX}` }],
  }),
})

function BackToEventsLink() {
  return (
    <Link to="/" className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-brand hover:underline">
      <ArrowLeft aria-hidden="true" className="size-4" />
      All events
    </Link>
  )
}

function TagEventListPending() {
  const { name } = Route.useParams()

  return (
    <>
      <BackToEventsLink />
      <EventsHero title={`${name} Events`} />
      <p className={STATUS_MESSAGE_CLASS}>Loading upcoming meetups…</p>
    </>
  )
}

function TagEventListError({ error }: ErrorComponentProps) {
  const { name } = Route.useParams()
  const errorMessage = error instanceof Error ? error.message : GENERIC_ERROR_MESSAGE

  return (
    <>
      <BackToEventsLink />
      <EventsHero title={`${name} Events`} />
      <p role="alert" className={STATUS_MESSAGE_CLASS}>
        {errorMessage}
      </p>
    </>
  )
}

function TagEventListPage() {
  const { tag, upcomingEvents } = Route.useLoaderData()

  return (
    <>
      <BackToEventsLink />
      <EventsHero title={`${tag} Events`} />
      <UpcomingEventList upcomingEvents={upcomingEvents} />
    </>
  )
}
