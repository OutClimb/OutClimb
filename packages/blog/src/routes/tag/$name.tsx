'use client'

import { ArrowLeft } from 'lucide-react'
import { createFileRoute, Link, type ErrorComponentProps } from '@tanstack/react-router'
import { GENERIC_ERROR_MESSAGE } from '@/api/client'
import { fetchPostsForTag } from '@/api/posts'
import { PostListHero } from '@/components/post-list-hero'
import { PostList } from '@/components/post-list'

const PAGE_TITLE_SUFFIX = 'OutClimb - Queer Climbing'
const STATUS_MESSAGE_CLASS = 'rounded-xl border border-line bg-white p-6 text-ink-soft shadow-card'

export const Route = createFileRoute('/tag/$name')({
  component: TagPostListPage,
  loader: ({ params }) => fetchPostsForTag(params.name),
  pendingComponent: TagPostListPending,
  errorComponent: TagPostListError,
  head: ({ loaderData, params }) => ({
    meta: [{ title: `${loaderData?.tag ?? params.name} Posts — ${PAGE_TITLE_SUFFIX}` }],
  }),
})

function BackToPostsLink() {
  return (
    <Link to="/" className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-brand hover:underline">
      <ArrowLeft aria-hidden="true" className="size-4" />
      All posts
    </Link>
  )
}

function TagPostListPending() {
  const { name } = Route.useParams()

  return (
    <>
      <BackToPostsLink />
      <PostListHero title={`${name} Posts`} />
      <p className={STATUS_MESSAGE_CLASS}>Loading blog posts…</p>
    </>
  )
}

function TagPostListError({ error }: ErrorComponentProps) {
  const { name } = Route.useParams()
  const errorMessage = error instanceof Error ? error.message : GENERIC_ERROR_MESSAGE

  return (
    <>
      <BackToPostsLink />
      <PostListHero title={`${name} Posts`} />
      <p role="alert" className={STATUS_MESSAGE_CLASS}>
        {errorMessage}
      </p>
    </>
  )
}

function TagPostListPage() {
  const { tag, posts } = Route.useLoaderData()

  return (
    <>
      <BackToPostsLink />
      <PostListHero title={`${tag} Posts`} />
      <PostList posts={posts} />
    </>
  )
}
