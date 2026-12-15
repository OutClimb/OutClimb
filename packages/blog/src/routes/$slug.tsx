'use client'

import { ArrowLeft } from 'lucide-react'
import { createFileRoute, Link, type ErrorComponentProps } from '@tanstack/react-router'
import { GENERIC_ERROR_MESSAGE } from '@/api/client'
import { fetchPostDetail } from '@/api/posts'
import { PostDetailHeader, PostFeaturedImageBanner } from '@/components/post-detail-header'
import { PostMarkdown } from '@/components/post-markdown'
import { PostSidebar } from '@/components/post-sidebar'

const PAGE_TITLE_SUFFIX = 'OutClimb - Queer Climbing'
const STATUS_MESSAGE_CLASS = 'rounded-xl border border-line bg-white p-6 text-ink-soft shadow-card'

export const Route = createFileRoute('/$slug')({
  component: PostDetailPage,
  loader: ({ params }) => fetchPostDetail(params.slug),
  pendingComponent: PostDetailPending,
  errorComponent: PostDetailError,
  head: ({ loaderData }) => ({
    meta: [{ title: loaderData ? `${loaderData.title} — ${PAGE_TITLE_SUFFIX}` : PAGE_TITLE_SUFFIX }],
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

function PostDetailPending() {
  return (
    <>
      <BackToPostsLink />
      <p className={STATUS_MESSAGE_CLASS}>Loading post…</p>
    </>
  )
}

function PostDetailError({ error }: ErrorComponentProps) {
  const errorMessage = error instanceof Error ? error.message : GENERIC_ERROR_MESSAGE

  return (
    <>
      <BackToPostsLink />
      <p role="alert" className={STATUS_MESSAGE_CLASS}>
        {errorMessage}
      </p>
    </>
  )
}

function PostDetailPage() {
  const post = Route.useLoaderData()

  return (
    <>
      <BackToPostsLink />

      {post.featuredImage && <PostFeaturedImageBanner image={post.featuredImage} />}

      <div className="flex gap-6 lg:gap-14">
        <article className="flex-1 flex flex-col gap-8">
          <PostDetailHeader post={post} className="[grid-area:head]" />
          <PostMarkdown markdown={post.body} />
        </article>

        <PostSidebar links={post.links} className="w-360px flex-none" />
      </div>
    </>
  )
}
