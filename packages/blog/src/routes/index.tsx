'use client'

import { createFileRoute, type ErrorComponentProps } from '@tanstack/react-router'
import { GENERIC_ERROR_MESSAGE } from '@/api/client'
import { fetchPosts } from '@/api/posts'
import { PostListHero } from '@/components/post-list-hero'
import { PostList } from '@/components/post-list'

const PAGE_TITLE = 'Blog — OutClimb - Queer Climbing'
const STATUS_MESSAGE_CLASS = 'rounded-xl border border-line bg-white p-6 text-ink-soft shadow-card'

export const Route = createFileRoute('/')({
  component: PostListPage,
  loader: fetchPosts,
  pendingComponent: PostListPending,
  errorComponent: PostListError,
  head: () => ({ meta: [{ title: PAGE_TITLE }] }),
})

function PostListPending() {
  return (
    <>
      <PostListHero />
      <p className={STATUS_MESSAGE_CLASS}>Loading blog posts…</p>
    </>
  )
}

function PostListError({ error }: ErrorComponentProps) {
  const errorMessage = error instanceof Error ? error.message : GENERIC_ERROR_MESSAGE

  return (
    <>
      <PostListHero />
      <p role="alert" className={STATUS_MESSAGE_CLASS}>
        {errorMessage}
      </p>
    </>
  )
}

function PostListPage() {
  const posts = Route.useLoaderData()

  return (
    <>
      <PostListHero />
      <PostList posts={posts} />
    </>
  )
}
