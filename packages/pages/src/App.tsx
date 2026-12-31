'use client'

import { RouterProvider, createRouter } from '@tanstack/react-router'

import { PageNotFound } from './components/page-not-found'
import { routeTree } from './routeTree.gen'

const router = createRouter({
  defaultNotFoundComponent: PageNotFound,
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
