import type { ReactNode } from 'react'
import type { PageBlock } from '@/types/page'
import { PageContainer } from './page-container'

type HeroProps = {
  image: NonNullable<PageBlock['image']>
  title: string
  children?: ReactNode
}

export function Hero({ image, title, children }: HeroProps) {
  return (
    <div className="relative isolate flex h-[380px] overflow-hidden items-center text-white md:h-[500px]">
      <img
        src={image.url}
        srcSet={image.highResUrl ? `${image.url} 1x, ${image.highResUrl} 2x` : undefined}
        alt=""
        className="absolute inset-0 -z-10 size-full scale-105 object-cover object-center blur-[2px]"
      />
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-black/45" />
      <PageContainer className="py-24 text-center">
        <h1 className="text-4xl leading-[1.15] font-extrabold tracking-tight text-balance md:text-6xl">
          <span className="relative inline-block">
            {title}
            <MarkerUnderline />
          </span>
        </h1>
      </PageContainer>
      {children}
    </div>
  )
}

// A slightly uneven, tapered stroke, like one swipe of a marker.
function MarkerUnderline() {
  return (
    <svg
      aria-hidden="true"
      className="absolute top-full left-0 h-[0.3em] w-full fill-highlight"
      preserveAspectRatio="none"
      viewBox="0 0 300 20">
      <path d="M3 13 C60 6 140 2 215 3 C250 3 280 5 297 7 C300 8 299 11 295 11 C240 9 190 10 140 12 C95 14 50 17 6 19 C1 19 0 14 3 13 Z" />
    </svg>
  )
}
