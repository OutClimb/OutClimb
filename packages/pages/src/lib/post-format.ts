const POSTS_TIME_ZONE = 'America/Chicago'
const POSTS_LOCALE = 'en-US'

const postDateFormat = new Intl.DateTimeFormat(POSTS_LOCALE, {
  timeZone: POSTS_TIME_ZONE,
  month: 'short',
  day: 'numeric',
  year: 'numeric',
})

export function formatPostDate(publishedAt: string): string {
  return postDateFormat.format(new Date(publishedAt))
}
