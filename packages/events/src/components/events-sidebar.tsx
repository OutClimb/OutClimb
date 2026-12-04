import type { FormEvent } from 'react'
import { CONTACT_EMAIL } from '@outclimb/site/site-links'

const INPUT_CLASS =
  'h-10 w-full rounded-md border border-line bg-white px-3 text-sm text-ink shadow-input placeholder:text-ink-muted focus-visible:border-brand focus-visible:outline-none'
const LABEL_CLASS = 'text-sm leading-none font-medium text-ink'

interface SignupFieldProps {
  id: string
  label: string
  type: 'text' | 'email'
  autoComplete: string
  placeholder: string
}

function SignupField({ id, label, type, autoComplete, placeholder }: SignupFieldProps) {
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
        className={INPUT_CLASS}
      />
    </div>
  )
}

function preventSubmission(formEvent: FormEvent<HTMLFormElement>) {
  formEvent.preventDefault()
}

function EventsSignupCard() {
  return (
    <div className="flex flex-col gap-4 rounded-xl border border-line bg-white p-6 shadow-card">
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-semibold text-ink">Get new events by email</h2>
        <p className="text-sm text-ink-muted">We never sell your info.</p>
      </div>
      <form onSubmit={preventSubmission} className="flex flex-col gap-3">
        <SignupField id="firstName" label="First name" type="text" autoComplete="given-name" placeholder="Alex" />
        <SignupField id="lastName" label="Last name" type="text" autoComplete="family-name" placeholder="Rivera" />
        <SignupField id="email" label="Email" type="email" autoComplete="email" placeholder="you@example.com" />
        <button
          type="submit"
          className="flex h-10 items-center justify-center rounded-md bg-brand px-[18px] text-sm font-medium text-white shadow-control hover:bg-brand/90">
          Sign up
        </button>
      </form>
    </div>
  )
}

export function EventsSidebar() {
  return (
    <aside className="hidden flex-col gap-5 lg:flex">
      <EventsSignupCard />
      <p className="text-sm leading-[1.6] text-ink-muted">
        Questions about an event or accessibility needs? Email{' '}
        <a href={`mailto:${CONTACT_EMAIL}`} className="text-brand underline">
          {CONTACT_EMAIL}
        </a>
        .
      </p>
    </aside>
  )
}
