import { useState } from 'react'
import { getStatusMessage } from '../lib/form-status'
import type { Form } from '../types/form'
import { FormMessage } from './form-message'
import { RegistrationForm } from './registration-form'

const DEFAULT_SUCCESS_MESSAGE = 'Thank you! Your registration has been received.'

export function FormContent({ form }: { form: Form }) {
  const [submitted, setSubmitted] = useState(false)
  const statusMessage = getStatusMessage(form)

  if (submitted) return <FormMessage>{form.successMessage || DEFAULT_SUCCESS_MESSAGE}</FormMessage>
  if (statusMessage) return <FormMessage>{statusMessage}</FormMessage>

  return <RegistrationForm form={form} onSuccess={() => setSubmitted(true)} />
}
