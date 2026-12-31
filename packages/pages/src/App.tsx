'use client'

import { RouterProvider, createRouter } from '@tanstack/react-router'
import { SiteNotFound } from '@outclimb/site/site-not-found'

import { routeTree } from './routeTree.gen'

const router = createRouter({
  defaultNotFoundComponent: SiteNotFound,
  routeTree,
})

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}

export function App() {
  return <RouterProvider router={router} />
}
