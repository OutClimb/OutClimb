import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { Form } from '../types/form'
import { FormContent } from './form-content'

const FORM: Form = { id: 1, name: 'Clinic', slug: 'clinic', status: 'open', fields: [] }

describe('FormContent', () => {
  it('renders an open form', () => {
    expect(renderToStaticMarkup(<FormContent form={FORM} />)).toContain('<form')
  })

  it.each([
    ['notOpen', 'Registration is not open yet.'],
    ['closed', 'Registration for this event has closed.'],
    ['filled', 'This event is full.'],
  ] as const)('explains a %s form', (status, message) => {
    const markup = renderToStaticMarkup(<FormContent form={{ ...FORM, status }} />)

    expect(markup).toContain(message)
    expect(markup).not.toContain('<form')
  })

  it('prefers the message configured on the form', () => {
    const form: Form = { ...FORM, status: 'closed', closedMessage: 'See you next year.' }

    expect(renderToStaticMarkup(<FormContent form={form} />)).toContain('See you next year.')
  })
})
