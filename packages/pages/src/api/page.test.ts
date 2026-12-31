import { afterEach, describe, expect, it, vi } from 'vitest'
import { fetchPage } from '@/api/page'
import { NotFoundError } from '@/errors/not-found'

const stubFetchResponse = (status: number, body?: unknown) => {
  const fetchMock = vi.fn().mockResolvedValue({
    status,
    ok: status >= 200 && status < 300,
    json: () => (body === undefined ? Promise.reject(new Error('no body')) : Promise.resolve(body)),
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('fetchPage', () => {
  it('requests the homepage with an empty slug', async () => {
    const fetchMock = stubFetchResponse(200, {})

    await fetchPage('')

    expect(fetchMock).toHaveBeenCalledWith('/api/v1/pages?slug=')
  })

  it('encodes nested slugs', async () => {
    const fetchMock = stubFetchResponse(200, {})

    await fetchPage('community/volunteer')

    expect(fetchMock).toHaveBeenCalledWith('/api/v1/pages?slug=community%2Fvolunteer')
  })

  it('reports a missing page', async () => {
    stubFetchResponse(404)
    await expect(fetchPage('missing')).rejects.toThrow(NotFoundError)
  })

  it('surfaces rate limiting', async () => {
    stubFetchResponse(429)
    await expect(fetchPage('about-us')).rejects.toThrow('Too many requests. Please wait a moment and try again.')
  })

  it('reports server errors generically', async () => {
    stubFetchResponse(500)
    await expect(fetchPage('about-us')).rejects.toThrow('An error occurred. Please try again.')
  })
})
