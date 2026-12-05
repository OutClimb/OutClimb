import type { PublicEvent } from '@/types/event'

export const EVENTS_TIME_ZONE = 'America/Chicago'
export const EVENTS_LOCALE = 'en-US'
const GOOGLE_MAPS_SEARCH_URL = 'https://www.google.com/maps/search/?api=1&query='
const COORDINATES_PATTERN = /^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/

export const AREAS = ['all', 'saint-paul', 'minneapolis', 'suburbs'] as const
export type Area = (typeof AREAS)[number]

export const AREA_LABELS: Record<Area, string> = {
  all: 'All areas',
  'saint-paul': 'Saint Paul',
  minneapolis: 'Minneapolis',
  suburbs: 'Suburbs',
}

const SAINT_PAUL_CITY_NAMES = ['saint paul', 'st paul', 'st. paul']
const MINNEAPOLIS_CITY_NAMES = ['minneapolis']

export function classifyEventArea(city: string): Exclude<Area, 'all'> {
  const normalizedCity = city.trim().toLowerCase()
  if (SAINT_PAUL_CITY_NAMES.includes(normalizedCity)) return 'saint-paul'
  if (MINNEAPOLIS_CITY_NAMES.includes(normalizedCity)) return 'minneapolis'
  return 'suburbs'
}

export function filterEventsByArea(events: PublicEvent[], area: Area): PublicEvent[] {
  if (area === 'all') return events
  return events.filter((event) => classifyEventArea(event.city) === area)
}

function normalizeTag(tag: string): string {
  return tag.trim().toLowerCase()
}

export function filterEventsByTag(events: PublicEvent[], tag: string): PublicEvent[] {
  const normalizedTag = normalizeTag(tag)
  return events.filter((event) => event.tags.some((eventTag) => normalizeTag(eventTag) === normalizedTag))
}

export function findTagLabel(events: PublicEvent[], tag: string): string {
  const normalizedTag = normalizeTag(tag)
  const matchingTag = events.flatMap((event) => event.tags).find((eventTag) => normalizeTag(eventTag) === normalizedTag)
  return matchingTag ?? tag
}

export interface EventMonthGroup {
  label: string
  events: PublicEvent[]
}

const monthLabelFormat = new Intl.DateTimeFormat(EVENTS_LOCALE, {
  timeZone: EVENTS_TIME_ZONE,
  month: 'long',
  year: 'numeric',
})

export function groupEventsByMonth(events: PublicEvent[]): EventMonthGroup[] {
  const groups: EventMonthGroup[] = []
  for (const event of events) {
    const label = monthLabelFormat.format(new Date(event.startsAt))
    const currentGroup = groups.at(-1)
    if (currentGroup?.label === label) {
      currentGroup.events.push(event)
    } else {
      groups.push({ label, events: [event] })
    }
  }
  return groups
}

export interface EventDateParts {
  weekday: string
  day: string
  month: string
}

const datePartsFormat = new Intl.DateTimeFormat(EVENTS_LOCALE, {
  timeZone: EVENTS_TIME_ZONE,
  weekday: 'short',
  day: 'numeric',
  month: 'short',
})

export function formatEventDateParts(startsAt: string): EventDateParts {
  const parts = datePartsFormat.formatToParts(new Date(startsAt))
  const findPart = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value ?? ''
  return {
    weekday: findPart('weekday').toUpperCase(),
    day: findPart('day'),
    month: findPart('month').toUpperCase(),
  }
}

const startTimeFormat = new Intl.DateTimeFormat(EVENTS_LOCALE, {
  timeZone: EVENTS_TIME_ZONE,
  hour: 'numeric',
  minute: '2-digit',
})

export function formatEventStartTime(startsAt: string): string {
  return startTimeFormat.format(new Date(startsAt))
}

export function formatEventLocation(event: PublicEvent): string {
  if (event.locationName.toLowerCase().includes(event.city.toLowerCase())) {
    return event.locationName
  }
  return `${event.locationName}, ${event.city}`
}

export function parseCoordinates(address: string): string | null {
  const match = COORDINATES_PATTERN.exec(address)
  if (!match) return null
  const [, latitude, longitude] = match
  return `${latitude},${longitude}`
}

export function buildDirectionsUrl(event: PublicEvent): string {
  const coordinates = parseCoordinates(event.address)
  const query = coordinates ?? `${event.address}, ${event.city}, ${event.state} ${event.zip}`
  return GOOGLE_MAPS_SEARCH_URL + encodeURIComponent(query)
}

function pluralizeMeetup(count: number): string {
  return count === 1 ? 'meetup' : 'meetups'
}

export function formatMeetupCount(count: number): string {
  return `${count} ${pluralizeMeetup(count)}`
}

export function formatUpcomingMeetupCount(count: number): string {
  return `${count} upcoming ${pluralizeMeetup(count)}`
}
