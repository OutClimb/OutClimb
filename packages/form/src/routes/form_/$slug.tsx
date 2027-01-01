'use client'

import { type ReactNode } from 'react'
import { createFileRoute, HeadContent, type ErrorComponentProps } from '@tanstack/react-router'
import { fetchForm } from '@outclimb/form-renderer/api'
import { FormContent } from '@outclimb/form-renderer/form-content'
import { FormMessage } from '@outclimb/form-renderer/form-message'
import { NotFoundError } from '@outclimb/form-renderer/not-found-error'
import { SiteLogo } from '@outclimb/site/site-logo'

export const Route = createFileRoute('/form_/$slug')({
  loader: ({ params }) => fetchForm(params.slug),
  component: FormPage,
  pendingComponent: FormPending,
  errorComponent: FormErrorPage,
  head: ({ loaderData }) => ({
    meta: [
      {
        title: loaderData ? `${loaderData.name} | OutClimb` : 'OutClimb Registration',
      },
    ],
  }),
})

function Layout({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <>
      <HeadContent />
      <main className="flex min-h-screen flex-col items-center px-4 py-12">
        <SiteLogo className="mx-auto h-24 w-auto" />
        {title && <h1 className="mt-10 text-center text-3xl font-bold text-slate-700 sm:text-4xl">{title}</h1>}
        <div className="mt-8 w-full max-w-xl rounded-xl bg-gray-100 p-6 shadow-md">{children}</div>
      </main>
    </>
  )
}

function FormPage() {
  const form = Route.useLoaderData()

  return (
    <Layout title={form.name}>
      <FormContent form={form} />
    </Layout>
  )
}

function FormPending() {
  return (
    <Layout>
      <FormMessage>Loading…</FormMessage>
    </Layout>
  )
}

function FormErrorPage({ error }: ErrorComponentProps) {
  return (
    <Layout>
      <FormMessage>
        {error instanceof NotFoundError
          ? "We couldn't find this form. Please check the link and try again."
          : (error instanceof Error && error.message) || 'An error occurred. Please try again.'}
      </FormMessage>
    </Layout>
  )
}
