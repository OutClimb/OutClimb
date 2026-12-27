'use client'

import { SiteFooter } from '@outclimb/site/site-footer'
import { SiteHeader } from '@outclimb/site/site-header'
import { EVENTS_URL } from '@outclimb/site/site-links'
import { createRootRoute, HeadContent, Outlet } from '@tanstack/react-router'

const RootLayout = () => {
  return (
    <>
      <HeadContent />
      <div className="flex min-h-screen flex-col bg-page text-ink">
        <SiteHeader activeUrl={EVENTS_URL} />
        <main className="mx-auto w-full max-w-[1240px] flex-1 px-4 pt-7 pb-14 md:px-6 md:pb-22">
          <Outlet />
        </main>
        <SiteFooter />
      </div>
    </>
  )
}

export const Route = createRootRoute({
  component: RootLayout,
})
