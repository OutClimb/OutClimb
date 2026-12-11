import { PostCard } from '@/components/post-card'
import { PostSidebar } from '@/components/post-sidebar'
import { formatPostCount } from '@/lib/post-list'
import type { PublicPost } from '@/types/post'

export function PostList({ posts }: { posts: PublicPost[] }) {
  return (
    <>
      <section className="flex flex-wrap items-center justify-between gap-4 pb-6">
        <div className="grid w-full grid-cols-2 gap-1 rounded-lg bg-track p-1 md:flex md:w-auto"></div>
        <span className="text-sm text-ink-muted">{formatPostCount(posts.length)}</span>
      </section>

      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="flex flex-col gap-9">
          {posts.length > 0 ? (
            posts.map((post, index) => <PostCard post={post} isLatest={index === 0} />)
          ) : (
            <p className="rounded-xl border border-line bg-white p-6 text-ink-soft shadow-card">
              No blog posts yet. Check back soon!
            </p>
          )}
        </div>
        <PostSidebar />
      </div>
    </>
  )
}
