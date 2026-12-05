'use client'

import { cn } from 'cn'
import { ArrowLeft } from 'lucide-react'
import { createFileRoute, Link, type ErrorComponentProps } from '@tanstack/react-router'
import { CONTACT_EMAIL, DISCORD_URL } from '@outclimb/site/site-links'
import { GENERIC_ERROR_MESSAGE } from '@/api/client'
import { fetchEventDetail } from '@/api/events'
import { EventDetailHeader, EventFeaturedImageBanner } from '@/components/event-detail-header'
import { EventDetailsCard } from '@/components/event-details-card'
import { EventMarkdown } from '@/components/event-markdown'

const PAGE_TITLE_SUFFIX = 'OutClimb - Queer Climbing'
const STATUS_MESSAGE_CLASS = 'rounded-xl border border-line bg-white p-6 text-ink-soft shadow-card'
const CALLOUT_LINK_CLASS = 'text-brand underline underline-offset-2'

const LAYOUT_WITH_IMAGE_CLASS =
  "[grid-template-areas:'img''head''aside''body'] lg:[grid-template-areas:'img_img''head_aside''body_aside']"
const LAYOUT_WITHOUT_IMAGE_CLASS =
  "[grid-template-areas:'head''aside''body'] lg:[grid-template-areas:'head_aside''body_aside']"

export const Route = createFileRoute('/$slug')({
  component: EventDetailPage,
  loader: ({ params }) => fetchEventDetail(params.slug),
  pendingComponent: EventDetailPending,
  errorComponent: EventDetailError,
  head: ({ loaderData }) => ({
    meta: [{ title: loaderData ? `${loaderData.event.title} — ${PAGE_TITLE_SUFFIX}` : PAGE_TITLE_SUFFIX }],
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

function EventDetailPending() {
  return (
    <>
      <BackToEventsLink />
      <p className={STATUS_MESSAGE_CLASS}>Loading event…</p>
    </>
  )
}

function EventDetailError({ error }: ErrorComponentProps) {
  const errorMessage = error instanceof Error ? error.message : GENERIC_ERROR_MESSAGE

  return (
    <>
      <BackToEventsLink />
      <p role="alert" className={STATUS_MESSAGE_CLASS}>
        {errorMessage}
      </p>
    </>
  )
}

function QuestionsCallout() {
  return (
    <p className="mt-8 rounded-[10px] bg-chip px-5 py-4 text-[15px] leading-[1.7] text-prose">
      More questions?{' '}
      <a href={`mailto:${CONTACT_EMAIL}`} className={CALLOUT_LINK_CLASS}>
        Reach out to us
      </a>{' '}
      or ask in our{' '}
      <a href={DISCORD_URL} target="_blank" rel="noreferrer" className={CALLOUT_LINK_CLASS}>
        Discord
      </a>
      .
    </p>
  )
}

function EventDetailPage() {
  const { event } = Route.useLoaderData()

  return (
    <>
      <BackToEventsLink />

      <div
        className={cn(
          'grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-x-14 lg:gap-y-8',
          event.featuredImage ? LAYOUT_WITH_IMAGE_CLASS : LAYOUT_WITHOUT_IMAGE_CLASS,
        )}>
        {event.featuredImage && <EventFeaturedImageBanner image={event.featuredImage} className="[grid-area:img]" />}
        <EventDetailHeader event={event} className="[grid-area:head]" />
        <EventDetailsCard event={event} className="[grid-area:aside] lg:sticky lg:top-24" />
        <article className="max-w-[720px] [grid-area:body]">
          <EventMarkdown markdown={event.body} />
          <QuestionsCallout />
        </article>
      </div>
    </>
  )
}
