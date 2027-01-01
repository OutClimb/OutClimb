import { describe, expect, it } from 'vitest'
import { selectUpcomingEvents } from '@/api/events'
import type { PublicEvent } from '@/types/event'

const buildEvent = (id: number, startsAt: string, endsAt: string) => ({ id, startsAt, endsAt }) as PublicEvent

describe('selectUpcomingEvents', () => {
  it('returns the soonest unfinished events, up to the count', () => {
    const events = [
      buildEvent(1, '2026-11-30T00:00:00Z', '2026-11-30T03:00:00Z'),
      buildEvent(2, '2026-12-20T00:00:00Z', '2026-12-20T03:00:00Z'),
      buildEvent(3, '2026-12-10T00:00:00Z', '2026-12-10T03:00:00Z'),
      buildEvent(4, '2026-12-01T11:00:00Z', '2026-12-01T14:00:00Z'),
    ]

    const upcoming = selectUpcomingEvents(events, new Date('2026-12-01T12:00:00Z'), 2)

    expect(upcoming.map((event) => event.id)).toEqual([4, 3])
  })
})
