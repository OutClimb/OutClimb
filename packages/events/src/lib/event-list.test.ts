import { describe, expect, it } from 'vitest'
import type { PublicEvent } from '@/types/event'
import {
  buildDirectionsUrl,
  classifyEventArea,
  filterEventsByArea,
  filterEventsByTag,
  findTagLabel,
  formatEventDateParts,
  formatEventLocation,
  formatEventStartTime,
  groupEventsByMonth,
  parseCoordinates,
} from '@/lib/event-list'
import { selectUpcomingEvents } from '@/api/events'

const buildEvent = (overrides: Partial<PublicEvent>): PublicEvent => ({
  id: 1,
  title: 'Meetup',
  slug: 'meetup',
  startsAt: '2026-12-01T00:00:00Z',
  endsAt: '2026-12-01T03:00:00Z',
  locationId: null,
  locationName: 'Bouldering Project',
  address: '1433 W 29th St',
  city: 'Minneapolis',
  state: 'MN',
  zip: '55408',
  featuredImage: { assetId: 1, url: '', highResAssetId: null, highResUrl: '', altText: '' },
  excerpt: '',
  body: '',
  tags: [],
  links: [],
  ...overrides,
})

describe('classifyEventArea', () => {
  it.each([
    ['Saint Paul', 'saint-paul'],
    ['St. Paul', 'saint-paul'],
    [' st paul ', 'saint-paul'],
    ['Minneapolis', 'minneapolis'],
    ['Bloomington', 'suburbs'],
    ['Plymouth', 'suburbs'],
  ])('puts %j in %s', (city, area) => {
    expect(classifyEventArea(city)).toBe(area)
  })
})

describe('filterEventsByArea', () => {
  const minneapolisEvent = buildEvent({ id: 1, city: 'Minneapolis' })
  const plymouthEvent = buildEvent({ id: 2, city: 'Plymouth' })

  it('keeps every event for all areas', () => {
    expect(filterEventsByArea([minneapolisEvent, plymouthEvent], 'all')).toEqual([minneapolisEvent, plymouthEvent])
  })

  it('keeps only events in the chosen area', () => {
    expect(filterEventsByArea([minneapolisEvent, plymouthEvent], 'suburbs')).toEqual([plymouthEvent])
  })
})

describe('central time handling', () => {
  const lateNovemberEveningUtc = '2026-12-01T02:00:00Z'

  it('groups by the month in Minnesota, not UTC', () => {
    const groups = groupEventsByMonth([
      buildEvent({ id: 1, startsAt: lateNovemberEveningUtc }),
      buildEvent({ id: 2, startsAt: '2026-12-03T00:00:00Z' }),
    ])

    expect(groups.map((group) => [group.label, group.events.map((event) => event.id)])).toEqual([
      ['November 2026', [1]],
      ['December 2026', [2]],
    ])
  })

  it('formats the date badge in Minnesota time', () => {
    expect(formatEventDateParts(lateNovemberEveningUtc)).toEqual({ weekday: 'MON', day: '30', month: 'NOV' })
  })

  it('formats the start time in Minnesota time', () => {
    expect(formatEventStartTime(lateNovemberEveningUtc)).toBe('8:00 PM')
  })
})

describe('selectUpcomingEvents', () => {
  const now = new Date('2026-12-01T12:00:00Z')

  it('drops finished events and sorts by start time', () => {
    const finished = buildEvent({ id: 1, startsAt: '2026-11-30T00:00:00Z', endsAt: '2026-11-30T03:00:00Z' })
    const later = buildEvent({ id: 2, startsAt: '2026-12-10T00:00:00Z', endsAt: '2026-12-10T03:00:00Z' })
    const inProgress = buildEvent({ id: 3, startsAt: '2026-12-01T11:00:00Z', endsAt: '2026-12-01T14:00:00Z' })

    expect(selectUpcomingEvents([finished, later, inProgress], now).map((event) => event.id)).toEqual([3, 2])
  })
})

describe('formatEventLocation', () => {
  it('adds the city to the location name', () => {
    expect(formatEventLocation(buildEvent({ locationName: 'Bouldering Project', city: 'Saint Paul' }))).toBe(
      'Bouldering Project, Saint Paul',
    )
  })

  it('does not repeat a city already in the location name', () => {
    expect(
      formatEventLocation(buildEvent({ locationName: 'Vertical Endeavors – Bloomington', city: 'Bloomington' })),
    ).toBe('Vertical Endeavors – Bloomington')
  })
})

describe('buildDirectionsUrl', () => {
  it('searches Google Maps for the full address', () => {
    expect(buildDirectionsUrl(buildEvent({}))).toBe(
      'https://www.google.com/maps/search/?api=1&query=1433%20W%2029th%20St%2C%20Minneapolis%2C%20MN%2055408',
    )
  })

  it('searches Google Maps for coordinates without the city, state, and zip', () => {
    expect(buildDirectionsUrl(buildEvent({ address: ' 44.9778 , -93.2650 ' }))).toBe(
      'https://www.google.com/maps/search/?api=1&query=44.9778%2C-93.2650',
    )
  })
})

describe('parseCoordinates', () => {
  it('normalizes a latitude and longitude pair', () => {
    expect(parseCoordinates('44.9778, -93.2650')).toBe('44.9778,-93.2650')
  })

  it('ignores street addresses', () => {
    expect(parseCoordinates('1433 W 29th St')).toBeNull()
  })
})

describe('filterEventsByTag', () => {
  const taggedEvents = [
    buildEvent({ id: 1, tags: ['Bouldering', 'Beginner Friendly'] }),
    buildEvent({ id: 2, tags: ['Top Rope'] }),
    buildEvent({ id: 3, tags: [] }),
  ]

  it('matches tags regardless of case or surrounding whitespace', () => {
    expect(filterEventsByTag(taggedEvents, ' beginner friendly ').map((event) => event.id)).toEqual([1])
  })

  it('returns nothing for an unknown tag', () => {
    expect(filterEventsByTag(taggedEvents, 'lead')).toEqual([])
  })
})

describe('findTagLabel', () => {
  it('uses the casing from the event data', () => {
    expect(findTagLabel([buildEvent({ tags: ['Beginner Friendly'] })], 'beginner friendly')).toBe('Beginner Friendly')
  })

  it('falls back to the requested tag when no event has it', () => {
    expect(findTagLabel([], 'lead')).toBe('lead')
  })
})
