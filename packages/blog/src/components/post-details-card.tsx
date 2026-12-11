import type { PostLink, PublicPost } from '@/types/post'
import { cn } from 'cn'
import { ArrowUpRight } from 'lucide-react'

const SECTION_DIVIDER_CLASS = 'border-t border-divider'

function PostActionLinks({ links }: { links: PostLink[] }) {
  return (
    <div className={cn(SECTION_DIVIDER_CLASS, 'flex flex-col gap-2.5 pt-5')}>
      {links.map((link) => (
        <a
          key={link.url}
          href={link.url}
          target="_blank"
          rel="noreferrer"
          className="flex h-11 items-center justify-center gap-2 rounded-md border border-line bg-white px-[18px] text-sm font-medium text-ink shadow-control hover:bg-track">
          {link.label}
          <ArrowUpRight aria-hidden="true" className="size-4 shrink-0" />
        </a>
      ))}
    </div>
  )
}

export function PostDetailsCard({ post, className }: { post: PublicPost; className?: string }) {
  return (
    <aside
      className={cn('flex flex-col gap-5 rounded-xl border border-line bg-white p-5 shadow-panel md:p-6', className)}>
      <PostActionLinks links={post.links} />
    </aside>
  )
}
