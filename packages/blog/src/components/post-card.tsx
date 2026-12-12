import { formatPostDateLabel } from '@/lib/post-detail'
import type { PublicPost } from '@/types/post'

export function PostCard({ post, isLatest }: { post: PublicPost; isLatest?: boolean }) {
  return (
    <article className="flex flex-wrap items-start gap-x-3.5 gap-y-3 rounded-xl bg-white p-4 shadow-card md:items-center md:gap-x-6 md:gap-y-4 md:px-6 md:py-5">
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <h3 className="flex flex-wrap items-center gap-2">
          {isLatest && <span className="rounded-md bg-ink px-2 py-0.5 text-xs font-semibold text-white">Latest</span>}
          <a
            href={`/${post.slug}`}
            className="text-lg leading-[1.3] font-semibold text-ink hover:underline focus:underline">
            {post.title}
          </a>
        </h3>
        <div className="flex flex-wrap items-center gap-2">
          <time dateTime={post.publishedAt} className="text-sm text-ink-muted">
            {formatPostDateLabel(post.publishedAt)}
          </time>
          {post.authoredBy && (
            <>
              <span className="text-sm text-ink">&#8226;</span>
              <span className="text-sm text-ink-muted">{`By ${post.authoredBy}`}</span>
            </>
          )}
        </div>

        <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink">{post.excerpt}</div>

        {post.tags.length > 0 && (
          <ul className="mt-0.5 flex flex-wrap gap-1.5">
            {post.tags.map((tag) => (
              <li key={tag}>
                <a
                  href={`/tag/${encodeURI(tag)}`}
                  className="rounded-md border border-line bg-chip px-[9px] py-[3px] text-xs font-medium text-ink-soft">
                  {tag}
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="grid w-full grid-cols-2 gap-2 md:flex md:w-auto">
        <a
          href={`/${post.slug}`}
          aria-label={`Details for ${post.title}`}
          className="flex h-10 items-center justify-center rounded-md border px-[18px] text-sm font-medium text-ink border-line bg-white shadow-control hover:bg-track">
          Read more
        </a>
      </div>
    </article>
  )
}
