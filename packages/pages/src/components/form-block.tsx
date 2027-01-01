import { fetchForm } from '@outclimb/form-renderer/api'
import { FormContent } from '@outclimb/form-renderer/form-content'
import { FormMessage } from '@outclimb/form-renderer/form-message'
import { NotFoundError } from '@outclimb/form-renderer/not-found-error'
import type { Form } from '@outclimb/form-renderer/types'
import { useEffect, useState } from 'react'

const LOADING_MESSAGE = 'Loading…'
const MISSING_FORM_MESSAGE = 'This form is no longer available.'

type LoadedForm = {
  form?: Form
  errorMessage?: string
}

function useLoadedForm(slug: string): LoadedForm {
  const [loadedForm, setLoadedForm] = useState<LoadedForm>({})

  useEffect(() => {
    let isStale = false

    fetchForm(slug).then(
      (form) => !isStale && setLoadedForm({ form }),
      (error: Error) => {
        const errorMessage = error instanceof NotFoundError ? MISSING_FORM_MESSAGE : error.message
        if (!isStale) setLoadedForm({ errorMessage })
      },
    )

    return () => {
      isStale = true
    }
  }, [slug])

  return loadedForm
}

export function FormBlock({ slug }: { slug: string }) {
  return <FormCard {...useLoadedForm(slug)} />
}

export function FormCard({ form, errorMessage }: LoadedForm) {
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-5 rounded-xl border border-line bg-white p-6 text-ink shadow-card">
      {form ? (
        <>
          <h2 className="text-center text-2xl leading-[1.2] font-bold">{form.name}</h2>
          <FormContent form={form} />
        </>
      ) : (
        <FormMessage>{errorMessage ?? LOADING_MESSAGE}</FormMessage>
      )}
    </div>
  )
}
