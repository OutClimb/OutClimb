import type { PublicEvent } from '@/types/event'
import { EVENTS_LOCALE, EVENTS_TIME_ZONE, parseCoordinates } from '@/lib/event-list'

const GOOGLE_CALENDAR_URL = 'https://calendar.google.com/calendar/render'
const ICS_PRODUCT_ID = '-//OutClimb//Events//EN'
const ICS_UID_DOMAIN = 'events.outclimb.gay'
const ICS_LINE_BREAK = '\r\n'

const shortDateFormat = new Intl.DateTimeFormat(EVENTS_LOCALE, {
  timeZone: EVENTS_TIME_ZONE,
  month: 'short',
  day: 'numeric',
  year: 'numeric',
})

const shortWeekdayFormat = new Intl.DateTimeFormat(EVENTS_LOCALE, {
  timeZone: EVENTS_TIME_ZONE,
  weekday: 'short',
})

export function formatEventDateLabel(startsAt: string): string {
  const startDate = new Date(startsAt)
  return `${shortWeekdayFormat.format(startDate)} · ${shortDateFormat.format(startDate)}`
}

const fullDateFormat = new Intl.DateTimeFormat(EVENTS_LOCALE, {
  timeZone: EVENTS_TIME_ZONE,
  weekday: 'long',
  month: 'long',
  day: 'numeric',
  year: 'numeric',
})

export function formatEventFullDate(startsAt: string): string {
  return fullDateFormat.format(new Date(startsAt))
}

const timeRangeFormat = new Intl.DateTimeFormat(EVENTS_LOCALE, {
  timeZone: EVENTS_TIME_ZONE,
  hour: 'numeric',
  minute: '2-digit',
  timeZoneName: 'short',
})

export function formatEventTimeRange(startsAt: string, endsAt: string): string {
  return timeRangeFormat.formatRange(new Date(startsAt), new Date(endsAt))
}

const shortMonthFormat = new Intl.DateTimeFormat(EVENTS_LOCALE, {
  timeZone: EVENTS_TIME_ZONE,
  month: 'short',
})

const dayOfMonthFormat = new Intl.DateTimeFormat(EVENTS_LOCALE, {
  timeZone: EVENTS_TIME_ZONE,
  day: 'numeric',
})

export function formatEventMonthAndDay(startsAt: string): { month: string; day: string } {
  const startDate = new Date(startsAt)
  return {
    month: shortMonthFormat.format(startDate).toUpperCase(),
    day: dayOfMonthFormat.format(startDate),
  }
}

export function formatCityStateZip(event: PublicEvent): string {
  return `${event.city}, ${event.state} ${event.zip}`
}

function formatFullAddress(event: PublicEvent): string {
  const coordinates = parseCoordinates(event.address)
  if (coordinates) return `${event.locationName}, ${coordinates}`
  return `${event.locationName}, ${event.address}, ${formatCityStateZip(event)}`
}

function formatCalendarTimestamp(isoDate: string): string {
  return new Date(isoDate)
    .toISOString()
    .replaceAll('-', '')
    .replaceAll(':', '')
    .replace(/\.\d{3}/, '')
}

export function buildGoogleCalendarUrl(event: PublicEvent, eventPageUrl: string): string {
  const searchParams = new URLSearchParams({
    action: 'TEMPLATE',
    text: event.title,
    dates: `${formatCalendarTimestamp(event.startsAt)}/${formatCalendarTimestamp(event.endsAt)}`,
    location: formatFullAddress(event),
    details: eventPageUrl,
  })
  return `${GOOGLE_CALENDAR_URL}?${searchParams.toString()}`
}

function escapeIcsText(text: string): string {
  return text.replaceAll('\\', '\\\\').replaceAll(';', '\\;').replaceAll(',', '\\,').replaceAll('\n', '\\n')
}

export function buildIcsContent(event: PublicEvent, eventPageUrl: string, generatedAt: Date): string {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    `PRODID:${ICS_PRODUCT_ID}`,
    'BEGIN:VEVENT',
    `UID:event-${event.id}@${ICS_UID_DOMAIN}`,
    `DTSTAMP:${formatCalendarTimestamp(generatedAt.toISOString())}`,
    `DTSTART:${formatCalendarTimestamp(event.startsAt)}`,
    `DTEND:${formatCalendarTimestamp(event.endsAt)}`,
    `SUMMARY:${escapeIcsText(event.title)}`,
    `LOCATION:${escapeIcsText(formatFullAddress(event))}`,
    `URL:${eventPageUrl}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ]
  return lines.join(ICS_LINE_BREAK) + ICS_LINE_BREAK
}

export function buildIcsDataUrl(event: PublicEvent, eventPageUrl: string, generatedAt: Date): string {
  return `data:text/calendar;charset=utf-8,${encodeURIComponent(buildIcsContent(event, eventPageUrl, generatedAt))}`
}
