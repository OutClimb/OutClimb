export const POST_TIME_ZONE = 'America/Chicago'
export const POST_LOCALE = 'en-US'

const shortDateFormat = new Intl.DateTimeFormat(POST_LOCALE, {
  timeZone: POST_TIME_ZONE,
  month: 'long',
  day: 'numeric',
  year: 'numeric',
})

export function formatPostDateLabel(publishedAt: string): string {
  const startDate = new Date(publishedAt)
  return shortDateFormat.format(startDate)
}
