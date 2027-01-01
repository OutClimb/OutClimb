import type { PublicEvent } from '@/types/event'

const EVENTS_TIME_ZONE = 'America/Chicago'
const EVENTS_LOCALE = 'en-US'
const GOOGLE_MAPS_SEARCH_URL = 'https://www.google.com/maps/search/?api=1&query='
const COORDINATES_PATTERN = /^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/

const datePartsFormat = new Intl.DateTimeFormat(EVENTS_LOCALE, {
  timeZone: EVENTS_TIME_ZONE,
  weekday: 'short',
  day: 'numeric',
  month: 'short',
})

const startTimeFormat = new Intl.DateTimeFormat(EVENTS_LOCALE, {
  timeZone: EVENTS_TIME_ZONE,
  hour: 'numeric',
  minute: '2-digit',
})

export function formatEventDateParts(startsAt: string): { weekday: string; day: string; month: string } {
  const parts = datePartsFormat.formatToParts(new Date(startsAt))
  const findPart = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value ?? ''

  return {
    weekday: findPart('weekday').toUpperCase(),
    day: findPart('day'),
    month: findPart('month').toUpperCase(),
  }
}

export function formatEventStartTime(startsAt: string): string {
  return startTimeFormat.format(new Date(startsAt))
}

export function formatEventLocation(event: PublicEvent): string {
  if (event.locationName.toLowerCase().includes(event.city.toLowerCase())) {
    return event.locationName
  }

  return `${event.locationName}, ${event.city}`
}

export function buildDirectionsUrl(event: PublicEvent): string {
  const coordinates = COORDINATES_PATTERN.exec(event.address)
  const query = coordinates
    ? `${coordinates[1]},${coordinates[2]}`
    : `${event.address}, ${event.city}, ${event.state} ${event.zip}`

  return GOOGLE_MAPS_SEARCH_URL + encodeURIComponent(query)
}
