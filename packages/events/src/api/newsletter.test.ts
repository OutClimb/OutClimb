import { afterEach, describe, expect, it, vi } from 'vitest'
import { subscribeToNewsletter } from '@/api/newsletter'

const stubFetchResponse = (status: number, body?: unknown) => {
  const fetchMock = vi.fn().mockResolvedValue({
    status,
    json: () => (body === undefined ? Promise.reject(new Error('no body')) : Promise.resolve(body)),
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

const signup = { firstName: 'Alex', lastName: 'Rivera', email: 'alex@example.test', altcha: 'payload', honeypot: '' }

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('subscribeToNewsletter', () => {
  it('posts the signup as json', async () => {
    const fetchMock = stubFetchResponse(200, {})

    await subscribeToNewsletter(signup)

    expect(fetchMock).toHaveBeenCalledWith('/api/v1/newsletter', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(signup),
    })
  })

  it('surfaces invalid details', async () => {
    stubFetchResponse(400)
    await expect(subscribeToNewsletter(signup)).rejects.toThrow('Please check your details and try again.')
  })

  it('surfaces a captcha failure', async () => {
    stubFetchResponse(403)
    await expect(subscribeToNewsletter(signup)).rejects.toThrow(
      "We couldn't verify that you're not a robot. Please try again.",
    )
  })

  it('surfaces rate limiting', async () => {
    stubFetchResponse(429)
    await expect(subscribeToNewsletter(signup)).rejects.toThrow(
      'Too many requests. Please wait a moment and try again.',
    )
  })

  it('reports server errors generically', async () => {
    stubFetchResponse(500)
    await expect(subscribeToNewsletter(signup)).rejects.toThrow('An error occurred. Please try again.')
  })
})
