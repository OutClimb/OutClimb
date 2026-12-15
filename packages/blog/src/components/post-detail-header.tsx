import { cn } from 'cn'
import { formatPostDateLabel } from '@/lib/post-detail'
import type { PostFeaturedImage, PublicPost } from '@/types/post'

export function PostFeaturedImageBanner({ image, className }: { image: PostFeaturedImage; className?: string }) {
  return (
    <img
      src={image.url}
      srcSet={image.highResUrl ? `${image.url} 1x, ${image.highResUrl} 2x` : undefined}
      alt={image.altText}
      className={cn('mb-5 h-55 w-full rounded-2xl bg-tint object-cover md:h-85 lg:h-105', className)}
    />
  )
}

export function PostDetailHeader({ post, className }: { post: PublicPost; className?: string }) {
  return (
    <header className={cn('flex flex-col gap-4', className)}>
      <h1 className="text-[2rem] leading-[1.05] font-extrabold tracking-[-0.03em] text-ink md:text-[2.4rem] lg:text-[3.5rem]">
        {post.title}
      </h1>
      <div className="flex flex-wrap items-center gap-2">
        <time dateTime={post.publishedAt} className="text-lg font-semibold text-brand">
          {formatPostDateLabel(post.publishedAt)}
        </time>
        {post.authoredBy && (
          <>
            <span className="text-sm text-ink">&#8226;</span>
            <span className="text-sm text-ink-muted">{`By ${post.authoredBy}`}</span>
          </>
        )}
      </div>
      {post.tags.length > 0 && (
        <ul className="flex flex-wrap gap-1.5">
          {post.tags.map((tag) => (
            <li key={tag}>
              <a
                href={`/tag/${encodeURI(tag)}`}
                className="rounded-md border border-line px-2.5 py-1 text-[13px] font-medium text-ink-soft">
                {tag}
              </a>
            </li>
          ))}
        </ul>
      )}
    </header>
  )
}
