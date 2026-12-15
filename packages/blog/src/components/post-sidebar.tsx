import 'altcha'
import type {} from 'altcha/types/react'
import type { AltchaWidgetElement } from 'altcha/types/generic'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { subscribeToNewsletter } from '@/api/newsletter'
import { ArrowUpRight } from 'lucide-react'
import type { PostLink } from '@/types/post'
import { cn } from '@/lib/utils'

const INPUT_CLASS =
  'h-10 w-full rounded-md border border-line bg-white px-3 text-sm text-ink shadow-input placeholder:text-ink-muted focus-visible:border-brand focus-visible:outline-none'
const LABEL_CLASS = 'text-sm leading-none font-medium text-ink'
const CAPTCHA_ERROR = "We couldn't verify that you're not a robot. Please try again."
const GENERIC_SUBMIT_ERROR = 'An error occurred. Please try again.'

interface SignupFieldProps {
  id: string
  label: string
  type: 'text' | 'email'
  autoComplete: string
  placeholder: string
  disabled: boolean
}

function SignupField({ id, label, type, autoComplete, placeholder, disabled }: SignupFieldProps) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className={LABEL_CLASS}>
        {label}
      </label>
      <input
        id={id}
        name={id}
        type={type}
        autoComplete={autoComplete}
        placeholder={placeholder}
        required
        disabled={disabled}
        className={INPUT_CLASS}
      />
    </div>
  )
}

function readFormField(formData: FormData, name: string): string {
  const value = formData.get(name)
  return typeof value === 'string' ? value : ''
}

function SignupCard() {
  const [submitError, setSubmitError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [subscribed, setSubscribed] = useState(false)
  const altchaRef = useRef<AltchaWidgetElement>(null)
  const altchaPayload = useRef<string | null>(null)
  const honeypotRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const widget = altchaRef.current
    if (!widget) return

    const handleStateChange = (e: Event) => {
      const { payload, state } = (e as CustomEvent<{ payload?: string; state: string }>).detail
      altchaPayload.current = state === 'verified' && payload ? payload : null
    }

    widget.addEventListener('statechange', handleStateChange)
    return () => widget.removeEventListener('statechange', handleStateChange)
  }, [])

  const handleSubmit = async (formEvent: FormEvent<HTMLFormElement>) => {
    formEvent.preventDefault()
    setSubmitError('')
    setSubmitting(true)

    const formData = new FormData(formEvent.currentTarget)
    try {
      // The widget usually finishes in the background while the fields are filled in.
      const altcha = altchaPayload.current ?? (await altchaRef.current?.verify())?.payload
      if (!altcha) {
        throw new Error(CAPTCHA_ERROR)
      }

      await subscribeToNewsletter({
        firstName: readFormField(formData, 'firstName'),
        lastName: readFormField(formData, 'lastName'),
        email: readFormField(formData, 'email'),
        altcha,
        honeypot: honeypotRef.current?.value ?? '',
      })
      setSubscribed(true)
    } catch (err) {
      // Each solution can only be used once, so start a fresh challenge for the retry.
      altchaPayload.current = null
      altchaRef.current?.reset()
      setSubmitError(err instanceof Error ? err.message : GENERIC_SUBMIT_ERROR)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="flex flex-col gap-4 rounded-xl border border-line bg-white p-6 shadow-card">
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-semibold text-ink">Get new posts by email</h2>
        <p className="text-sm text-ink-muted">We never sell your info.</p>
      </div>
      {subscribed ? (
        <p role="status" className="text-sm text-ink">
          Thanks for signing up! Keep an eye on your inbox for upcoming news.
        </p>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <SignupField
            id="firstName"
            label="First name"
            type="text"
            autoComplete="given-name"
            placeholder="Alex"
            disabled={submitting}
          />
          <SignupField
            id="lastName"
            label="Last name"
            type="text"
            autoComplete="family-name"
            placeholder="Rivera"
            disabled={submitting}
          />
          <SignupField
            id="email"
            label="Email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            disabled={submitting}
          />

          {/*
            Honeypot: hidden from people, but bots tend to fill in every field. The name avoids anything
            autofill recognizes, and the data attributes tell password managers to skip it.
          */}
          <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
            <label htmlFor="oc-confirm">Leave this field empty</label>
            <input
              ref={honeypotRef}
              id="oc-confirm"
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

          <altcha-widget
            ref={altchaRef}
            challenge="/api/v1/captcha"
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
            disabled={submitting}
            className="flex h-10 items-center justify-center rounded-md bg-brand px-[18px] text-sm font-medium text-white shadow-control hover:bg-brand/90 disabled:opacity-50">
            {submitting ? 'Signing up…' : 'Sign up'}
          </button>
        </form>
      )}
    </div>
  )
}

interface LinksCardProps {
  links: PostLink[]
}

function LinksCard({ links }: LinksCardProps) {
  return (
    <div className="flex flex-col gap-4 rounded-xl border border-line bg-white p-6 shadow-card">
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-semibold text-ink">Related Links</h2>
      </div>
      {links.map((link) => (
        <a
          key={link.url}
          href={link.url}
          target="_blank"
          rel="noreferrer"
          className="flex h-11 items-center justify-center gap-2 rounded-md border border-line bg-white px-[18px] text-sm font-medium text-ink shadow-control hover:bg-track">
          {link.label}
          <ArrowUpRight aria-hidden="true" className="size-4 shrink-0" />
        </a>
      ))}
    </div>
  )
}

interface PostSidebarProps {
  className?: string
  links?: PostLink[]
}

export function PostSidebar({ className, links }: PostSidebarProps) {
  return (
    <aside className={cn('hidden flex-col gap-5 lg:flex', className)}>
      {links && links.length > 0 && <LinksCard links={links} />}
      <SignupCard />
    </aside>
  )
}
