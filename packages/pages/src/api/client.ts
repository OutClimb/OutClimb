import { NotFoundError } from '@/errors/not-found'

export const GENERIC_ERROR_MESSAGE = 'An error occurred. Please try again.'

export const CAPTCHA_ERROR_MESSAGE = "We couldn't verify that you're not a robot. Please try again."

const HTTP_BAD_REQUEST = 400
const HTTP_FORBIDDEN = 403
const HTTP_NOT_FOUND = 404
const HTTP_TOO_MANY_REQUESTS = 429

export async function apiGet<T>(url: string): Promise<T> {
  const response = await sendRequest(url)
  return parseResponse<T>(response)
}

export async function apiPost<T>(url: string, body: unknown): Promise<T> {
  const response = await sendRequest(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  return parseResponse<T>(response)
}

async function sendRequest(url: string, init?: RequestInit): Promise<Response> {
  try {
    return await (init ? fetch(url, init) : fetch(url))
  } catch {
    throw new Error(GENERIC_ERROR_MESSAGE)
  }
}

async function parseResponse<T>(response: Response): Promise<T> {
  if (response.status === HTTP_BAD_REQUEST) {
    throw new Error('Please check your details and try again.')
  } else if (response.status === HTTP_FORBIDDEN) {
    throw new Error(CAPTCHA_ERROR_MESSAGE)
  } else if (response.status === HTTP_NOT_FOUND) {
    throw new NotFoundError()
  } else if (response.status === HTTP_TOO_MANY_REQUESTS) {
    throw new Error('Too many requests. Please wait a moment and try again.')
  } else if (!response.ok) {
    throw new Error(GENERIC_ERROR_MESSAGE)
  }

  try {
    return (await response.json()) as T
  } catch {
    throw new Error(GENERIC_ERROR_MESSAGE)
  }
}
