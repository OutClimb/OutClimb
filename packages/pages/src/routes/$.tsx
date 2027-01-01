'use client'

import { createFileRoute, notFound, type ErrorComponentProps } from '@tanstack/react-router'
import { GENERIC_ERROR_MESSAGE } from '@/api/client'
import { fetchPage } from '@/api/page'
import { PageSections } from '@/components/page-sections'
import { StatusMessage } from '@/components/status-message'
import { NotFoundError } from '@/errors/not-found'
import { takeEmbeddedPage } from '@/lib/embedded-page'

const PAGE_TITLE_SUFFIX = 'OutClimb - Queer Climbing'
const HOMEPAGE_SLUG = ''

export const Route = createFileRoute('/$')({
  component: ContentPage,
  loader: ({ params }) => loadPage(params._splat ?? HOMEPAGE_SLUG),
  pendingComponent: ContentPagePending,
  errorComponent: ContentPageError,
  head: ({ loaderData }) => ({
    meta: [
      {
        title:
          loaderData && loaderData.name !== 'Home' ? `${loaderData.name} | ${PAGE_TITLE_SUFFIX}` : PAGE_TITLE_SUFFIX,
      },
    ],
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
  return <StatusMessage>Loading page…</StatusMessage>
}

function ContentPageError({ error }: ErrorComponentProps) {
  const errorMessage = error instanceof Error ? error.message : GENERIC_ERROR_MESSAGE

  return <StatusMessage role="alert">{errorMessage}</StatusMessage>
}

function ContentPage() {
  const page = Route.useLoaderData()

  return <PageSections sections={page.sections} />
}
