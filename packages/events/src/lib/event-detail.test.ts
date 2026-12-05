import { describe, expect, it } from 'vitest'
import type { PublicEvent } from '@/types/event'
import {
  buildGoogleCalendarUrl,
  buildIcsContent,
  formatEventDateLabel,
  formatEventFullDate,
  formatEventMonthAndDay,
  formatEventTimeRange,
} from '@/lib/event-detail'

const EVENT_PAGE_URL = 'https://events.outclimb.gay/mcc-meetup'

const buildEvent = (overrides: Partial<PublicEvent>): PublicEvent => ({
  id: 1,
  title: 'Meetup',
  slug: 'meetup',
  startsAt: '2026-12-12T00:00:00Z',
  endsAt: '2026-12-12T03:00:00Z',
  locationId: null,
  locationName: 'Minnesota Climbing Cooperative',
  address: '1620 Central Avenue Northeast',
  city: 'Minneapolis',
  state: 'MN',
  zip: '55413',
  featuredImage: null,
  excerpt: '',
  body: '',
  tags: [],
  links: [],
  ...overrides,
})

describe('event date formatting', () => {
  const event = buildEvent({})

  it('formats dates in Central time, not UTC', () => {
    expect(formatEventDateLabel(event.startsAt)).toBe('Fri · Dec 11, 2026')
    expect(formatEventFullDate(event.startsAt)).toBe('Friday, December 11, 2026')
    expect(formatEventMonthAndDay(event.startsAt)).toEqual({ month: 'DEC', day: '11' })
  })

  it('formats the time range with the time zone', () => {
    expect(formatEventTimeRange(event.startsAt, event.endsAt)).toMatch(/^6:00\s–\s9:00\sPM CST$/)
  })
})

describe('calendar links', () => {
  const event = buildEvent({ title: 'Climb; then, chat' })

  it('builds a Google Calendar link with UTC timestamps', () => {
    const calendarUrl = new URL(buildGoogleCalendarUrl(event, EVENT_PAGE_URL))
    expect(calendarUrl.searchParams.get('dates')).toBe('20261212T000000Z/20261212T030000Z')
    expect(calendarUrl.searchParams.get('text')).toBe('Climb; then, chat')
    expect(calendarUrl.searchParams.get('details')).toBe(EVENT_PAGE_URL)
  })

  it('builds an ICS file with escaped text and CRLF line endings', () => {
    const icsContent = buildIcsContent(event, EVENT_PAGE_URL, new Date('2026-12-01T12:00:00Z'))
    const lines = icsContent.split('\r\n')
    expect(lines).toContain('DTSTAMP:20261201T120000Z')
    expect(lines).toContain('DTSTART:20261212T000000Z')
    expect(lines).toContain('DTEND:20261212T030000Z')
    expect(lines).toContain('SUMMARY:Climb\\; then\\, chat')
    expect(lines).toContain(
      'LOCATION:Minnesota Climbing Cooperative\\, 1620 Central Avenue Northeast\\, Minneapolis\\, MN 55413',
    )
  })
})
