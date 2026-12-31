'use client'

import { createFileRoute, notFound, type ErrorComponentProps } from '@tanstack/react-router'
import { GENERIC_ERROR_MESSAGE } from '@/api/client'
import { fetchPage } from '@/api/page'
import { NotFoundError } from '@/errors/not-found'
import { takeEmbeddedPage } from '@/lib/embedded-page'

const PAGE_TITLE_SUFFIX = 'OutClimb - Queer Climbing'
const HOMEPAGE_SLUG = ''
const STATUS_MESSAGE_CLASS = 'rounded-xl border border-line bg-white p-6 text-ink-soft shadow-card'

export const Route = createFileRoute('/$')({
  component: ContentPage,
  loader: ({ params }) => loadPage(params._splat ?? HOMEPAGE_SLUG),
  pendingComponent: ContentPagePending,
  errorComponent: ContentPageError,
  head: ({ loaderData }) => ({
    meta: [{ title: loaderData ? `${loaderData.name} | ${PAGE_TITLE_SUFFIX}` : PAGE_TITLE_SUFFIX }],
  }),
})

async function loadPage(slug: string) {
  const embeddedPage = takeEmbeddedPage(slug)
  if (embeddedPage) return embeddedPage

  try {
    return await fetchPage(slug)
  } catch (error) {
    if (error instanceof NotFoundError) {
      throw notFound()
    }
    throw error
  }
}

function ContentPagePending() {
  return <p className={STATUS_MESSAGE_CLASS}>Loading page…</p>
}

function ContentPageError({ error }: ErrorComponentProps) {
  const errorMessage = error instanceof Error ? error.message : GENERIC_ERROR_MESSAGE

  return (
    <p role="alert" className={STATUS_MESSAGE_CLASS}>
      {errorMessage}
    </p>
  )
}

function ContentPage() {
  const page = Route.useLoaderData()

  return <h1 className="text-3xl font-extrabold tracking-tight text-ink md:text-5xl">{page.name}</h1>
}
