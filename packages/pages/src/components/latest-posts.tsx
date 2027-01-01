import { BLOG_URL } from '@outclimb/site/site-links'
import { fetchLatestPosts } from '@/api/posts'
import { useLoadedList, type LoadedList } from '@/hooks/use-loaded-list'
import type { PublicPost } from '@/types/post'
import { ListBlockHeader } from './list-block-header'
import { PostCard } from './post-card'

const LOADING_MESSAGE = 'Loading posts…'
const NO_POSTS_MESSAGE = 'No posts yet. Check back soon!'

type LatestPostsProps = {
  count: number
  title?: string
  subtitle?: string
}

type LatestPostsListProps = LoadedList<PublicPost> & Omit<LatestPostsProps, 'count'>

export function LatestPosts({ count, title, subtitle }: LatestPostsProps) {
  const list = useLoadedList(fetchLatestPosts, count)

  return <LatestPostsList {...list} title={title} subtitle={subtitle} />
}

export function LatestPostsList({ items, errorMessage, title, subtitle }: LatestPostsListProps) {
  return (
    <div className="@container flex flex-col gap-5">
      <ListBlockHeader title={title} subtitle={subtitle} linkUrl={BLOG_URL} linkLabel="View all posts" />
      <PostGrid items={items} errorMessage={errorMessage} />
    </div>
  )
}

function PostGrid({ items, errorMessage }: LoadedList<PublicPost>) {
  if (errorMessage || !items?.length) {
    const message = errorMessage ?? (items ? NO_POSTS_MESSAGE : LOADING_MESSAGE)

    return (
      <p role="status" className="text-(--section-text)">
        {message}
      </p>
    )
  }

  return (
    <ul className="grid gap-4 @lg:grid-cols-2 @4xl:grid-cols-4">
      {items.map((post) => (
        <li key={post.id}>
          <PostCard post={post} />
        </li>
      ))}
    </ul>
  )
}
