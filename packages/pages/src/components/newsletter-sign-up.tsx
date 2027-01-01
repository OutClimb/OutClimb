import 'altcha'
import type {} from 'altcha/types/react'
import type { AltchaWidgetElement } from 'altcha/types/generic'
import { useEffect, useId, useRef, useState, type FormEvent, type InputHTMLAttributes, type Ref } from 'react'
import { subscribeToNewsletter } from '@/api/newsletter'
import { CAPTCHA_ERROR_MESSAGE, GENERIC_ERROR_MESSAGE } from '@/api/client'

const CAPTCHA_CHALLENGE_URL = '/api/v1/captcha'
const INPUT_CLASS =
  'h-10 w-full rounded-md border border-line bg-white px-3 text-sm text-ink shadow-input placeholder:text-ink-muted focus-visible:border-brand focus-visible:outline-none'

type SignupFieldProps = InputHTMLAttributes<HTMLInputElement> & {
  name: string
  label: string
}

function SignupField({ label, ...inputProps }: SignupFieldProps) {
  const id = useId()

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-sm leading-none font-medium text-ink">
        {label}
      </label>
      <input id={id} required className={INPUT_CLASS} {...inputProps} />
    </div>
  )
}

// Hidden from people, but bots tend to fill in every field. The name avoids anything autofill
// recognizes, and the data attributes tell password managers to skip it.
function HoneypotField({ inputRef }: { inputRef: Ref<HTMLInputElement> }) {
  const id = useId()

  return (
    <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
      <label htmlFor={id}>Leave this field empty</label>
      <input
        ref={inputRef}
        id={id}
        name="oc-confirm"
        type="text"
        tabIndex={-1}
        autoComplete="off"
        data-1p-ignore
        data-lpignore="true"
        data-bwignore
        data-form-type="other"
      />
    </div>
  )
}

function useCaptcha() {
  const widgetRef = useRef<AltchaWidgetElement>(null)
  const payloadRef = useRef<string | null>(null)

  useEffect(() => {
    const widget = widgetRef.current
    if (!widget) return

    const handleStateChange = (event: Event) => {
      const { payload, state } = (event as CustomEvent<{ payload?: string; state: string }>).detail
      payloadRef.current = state === 'verified' && payload ? payload : null
    }

    widget.addEventListener('statechange', handleStateChange)
    return () => widget.removeEventListener('statechange', handleStateChange)
  }, [])

  // The widget usually finishes in the background while the fields are filled in.
  const solveCaptcha = async () => {
    const payload = payloadRef.current ?? (await widgetRef.current?.verify())?.payload
    if (!payload) {
      throw new Error(CAPTCHA_ERROR_MESSAGE)
    }

    return payload
  }

  // Each solution can only be used once, so a retry needs a fresh challenge.
  const resetCaptcha = () => {
    payloadRef.current = null
    widgetRef.current?.reset()
  }

  return { widgetRef, solveCaptcha, resetCaptcha }
}

function readFormField(formData: FormData, name: string): string {
  const value = formData.get(name)
  return typeof value === 'string' ? value : ''
}

function SignupForm({ onSubscribed }: { onSubscribed: () => void }) {
  const [submitError, setSubmitError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const honeypotRef = useRef<HTMLInputElement>(null)
  const { widgetRef, solveCaptcha, resetCaptcha } = useCaptcha()

  const handleSubmit = async (formEvent: FormEvent<HTMLFormElement>) => {
    formEvent.preventDefault()
    setSubmitError('')
    setIsSubmitting(true)

    const formData = new FormData(formEvent.currentTarget)
    try {
      await subscribeToNewsletter({
        firstName: readFormField(formData, 'firstName'),
        lastName: readFormField(formData, 'lastName'),
        email: readFormField(formData, 'email'),
        altcha: await solveCaptcha(),
        honeypot: honeypotRef.current?.value ?? '',
      })
      onSubscribed()
    } catch (error) {
      resetCaptcha()
      setSubmitError(error instanceof Error ? error.message : GENERIC_ERROR_MESSAGE)
      setIsSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
      <div className="grid gap-3 @sm:grid-cols-2">
        <SignupField
          name="firstName"
          label="First name"
          autoComplete="given-name"
          placeholder="Alex"
          disabled={isSubmitting}
        />
        <SignupField
          name="lastName"
          label="Last name"
          autoComplete="family-name"
          placeholder="Rivera"
          disabled={isSubmitting}
        />
      </div>
      <SignupField
        name="email"
        type="email"
        label="Email"
        autoComplete="email"
        placeholder="you@example.com"
        disabled={isSubmitting}
      />

      <HoneypotField inputRef={honeypotRef} />

      <altcha-widget
        ref={widgetRef}
        challenge={CAPTCHA_CHALLENGE_URL}
        auto="onfocus"
        style={{
          '--altcha-max-width': '100%',
          '--altcha-color-base': 'var(--color-white)',
          '--altcha-border-radius': 'var(--radius-lg)',
          '--altcha-color-primary': 'var(--primary)',
        }}
      />

      {submitError && (
        <p role="alert" className="text-sm text-destructive">
          {submitError}
        </p>
      )}

      <button
        type="submit"
        disabled={isSubmitting}
        className="flex h-10 items-center justify-center rounded-md bg-brand px-[18px] text-sm font-medium text-white shadow-control hover:bg-brand/90 disabled:opacity-50">
        {isSubmitting ? 'Signing up…' : 'Sign up'}
      </button>
    </form>
  )
}

export function NewsletterSignUp() {
  const [isSubscribed, setIsSubscribed] = useState(false)

  return (
    <div className="@container mx-auto flex w-full max-w-[560px] flex-col gap-4 rounded-xl border border-line bg-white p-6 shadow-card">
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-semibold text-ink">Get OutClimb news by email</h2>
        <p className="text-sm text-ink-muted">We never sell your info.</p>
      </div>
      {isSubscribed ? (
        <p role="status" className="text-sm text-ink">
          Thanks for signing up! Keep an eye on your inbox for upcoming news.
        </p>
      ) : (
        <SignupForm onSubscribed={() => setIsSubscribed(true)} />
      )}
    </div>
  )
}
