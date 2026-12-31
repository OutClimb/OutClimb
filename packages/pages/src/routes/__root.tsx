'use client'

import { SiteFooter } from '@outclimb/site/site-footer'
import { SiteHeader } from '@outclimb/site/site-header'
import { HOME_URL } from '@outclimb/site/site-links'
import { createRootRoute, HeadContent, Outlet, useLocation } from '@tanstack/react-router'

const RootLayout = () => {
  const pathname = useLocation({ select: (location) => location.pathname })

  return (
    <>
      <HeadContent />
      <div className="flex min-h-screen flex-col bg-page text-ink">
        <SiteHeader activeUrl={`${HOME_URL}${pathname}`} />
        <main className="flex w-full flex-1 flex-col">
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
