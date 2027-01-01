import { afterEach, describe, expect, it, vi } from 'vitest'
import { subscribeToNewsletter } from '@/api/newsletter'

const SIGNUP = { firstName: 'Alex', lastName: 'Rivera', email: 'alex@example.com', altcha: 'payload', honeypot: '' }

const stubFetchResponse = (status: number) => {
  const fetchMock = vi.fn().mockResolvedValue({
    status,
    ok: status >= 200 && status < 300,
    json: () => Promise.resolve({}),
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('subscribeToNewsletter', () => {
  it('posts the signup as JSON', async () => {
    const fetchMock = stubFetchResponse(200)

    await subscribeToNewsletter(SIGNUP)

    expect(fetchMock).toHaveBeenCalledWith('/api/v1/newsletter', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(SIGNUP),
    })
  })

  it.each([
    [400, 'Please check your details and try again.'],
    [403, "We couldn't verify that you're not a robot. Please try again."],
    [429, 'Too many requests. Please wait a moment and try again.'],
    [500, 'An error occurred. Please try again.'],
  ])('explains a %i response', async (status, message) => {
    stubFetchResponse(status)
    await expect(subscribeToNewsletter(SIGNUP)).rejects.toThrow(message)
  })
})
