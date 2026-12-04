export const GENERIC_ERROR_MESSAGE = 'An error occurred. Please try again.'

const HTTP_TOO_MANY_REQUESTS = 429
const HTTP_FIRST_NON_SUCCESS = 300

export async function apiGet<T>(url: string): Promise<T> {
  let response: Response
  try {
    response = await fetch(url, { method: 'GET' })
  } catch {
    throw new Error(GENERIC_ERROR_MESSAGE)
  }

  if (response.status === HTTP_TOO_MANY_REQUESTS) {
    throw new Error('Too many requests. Please wait a moment and try again.')
  } else if (response.status >= HTTP_FIRST_NON_SUCCESS) {
    throw new Error(GENERIC_ERROR_MESSAGE)
  }

  try {
    return (await response.json()) as T
  } catch {
    throw new Error(GENERIC_ERROR_MESSAGE)
  }
}
