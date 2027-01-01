import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { PublicEvent } from '@/types/event'
import { UpcomingEventsList } from './upcoming-events'

const EVENT: PublicEvent = {
  id: 1,
  title: 'Meetup',
  slug: 'meetup',
  startsAt: '2026-12-01T02:00:00Z',
  endsAt: '2026-12-01T05:00:00Z',
  locationName: 'Bouldering Project',
  address: '1433 W 29th St',
  city: 'Minneapolis',
  state: 'MN',
  zip: '55408',
  tags: ['Top Rope'],
}

describe('UpcomingEventsList', () => {
  it('links to the events site', () => {
    const markup = renderToStaticMarkup(<UpcomingEventsList events={[EVENT]} />)

    expect(markup).toContain('href="https://events.outclimb.gay"')
    expect(markup).toContain('href="https://events.outclimb.gay/meetup"')
    expect(markup).toContain('href="https://events.outclimb.gay/tag/Top%20Rope"')
  })

  it('marks only the first event as next up', () => {
    const markup = renderToStaticMarkup(<UpcomingEventsList events={[EVENT, { ...EVENT, id: 2 }]} />)

    expect(markup.match(/Next up/g)).toHaveLength(1)
  })

  it.each([
    [{}, 'Loading events…'],
    [{ events: [] }, 'No upcoming events right now.'],
    [{ errorMessage: 'Too many requests.' }, 'Too many requests.'],
  ])('explains an empty list given %j', (props, message) => {
    expect(renderToStaticMarkup(<UpcomingEventsList {...props} />)).toContain(message)
  })
})
