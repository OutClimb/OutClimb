import { lazy, Suspense } from 'react'
import type { PageBlock as PageBlockData } from '@/types/page'
import { HeaderBlock } from './header-block'
import { ImageBlock } from './image-block'
import { LatestPosts } from './latest-posts'
import { RichText } from './rich-text'
import { UpcomingEvents } from './upcoming-events'

// Loaded on demand, so that only pages with these blocks download the captcha and form libraries.
const FormBlock = lazy(() => import('./form-block').then((module) => ({ default: module.FormBlock })))
const NewsletterSignUp = lazy(() =>
  import('./newsletter-sign-up').then((module) => ({ default: module.NewsletterSignUp })),
)

export function PageBlock({ block }: { block: PageBlockData }) {
  switch (block.type) {
    case 'rich_text':
      return <RichText markdown={block.options.body ?? ''} />
    case 'image':
      return block.image && <ImageBlock image={block.image} altText={block.options.altText ?? ''} />
    case 'header':
      return block.image && <HeaderBlock image={block.image} options={block.options} />
    case 'upcoming_events':
      return block.options.count ? (
        <UpcomingEvents count={block.options.count} title={block.options.title} subtitle={block.options.subtitle} />
      ) : null
    case 'latest_posts':
      return block.options.count ? (
        <LatestPosts count={block.options.count} title={block.options.title} subtitle={block.options.subtitle} />
      ) : null
    case 'newsletter_sign_up':
      return (
        <Suspense>
          <NewsletterSignUp />
        </Suspense>
      )
    case 'form':
      return (
        block.form && (
          <Suspense>
            <FormBlock key={block.form.slug} slug={block.form.slug} />
          </Suspense>
        )
      )
    default:
      return null
  }
}
