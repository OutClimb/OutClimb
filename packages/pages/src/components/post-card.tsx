import { BLOG_URL } from '@outclimb/site/site-links'
import { ArrowRight, Mountain } from 'lucide-react'
import { formatPostDate } from '@/lib/post-format'
import type { PublicPost } from '@/types/post'

const IMAGE_CLASS = 'aspect-[2/1] w-full bg-tint'

export function PostCard({ post }: { post: PublicPost }) {
  const postUrl = `${BLOG_URL}/${post.slug}`

  return (
    <article className="flex h-full flex-col overflow-hidden rounded-xl border border-line bg-white shadow-card">
      <PostImage image={post.featuredImage} />
      <div className="flex flex-1 flex-col items-start gap-2 p-4">
        <time dateTime={post.publishedAt} className="text-sm text-ink-muted">
          {formatPostDate(post.publishedAt)}
        </time>
        <h3 className="text-lg leading-[1.3] font-semibold text-ink">
          <a href={postUrl} className="hover:underline focus:underline">
            {post.title}
          </a>
        </h3>
        <p className="text-sm leading-[1.6] text-ink-soft">{post.excerpt}</p>
        <a
          href={postUrl}
          aria-label={`Read more about ${post.title}`}
          className="mt-auto flex items-center gap-1.5 pt-3 text-sm font-semibold text-brand hover:underline focus:underline">
          Read more
          <ArrowRight aria-hidden="true" className="size-4" />
        </a>
      </div>
    </article>
  )
}

function PostImage({ image }: { image: PublicPost['featuredImage'] }) {
  if (!image) {
    return (
      <div aria-hidden="true" className={`${IMAGE_CLASS} flex items-center justify-center`}>
        <Mountain className="size-10 text-tint-ink" />
      </div>
    )
  }

  return (
    <img
      src={image.url}
      srcSet={image.highResUrl ? `${image.url} 1x, ${image.highResUrl} 2x` : undefined}
      alt={image.altText}
      className={`${IMAGE_CLASS} object-cover`}
    />
  )
}
