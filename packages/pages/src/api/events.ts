import type { PublicEvent } from '@/types/event'
import { apiGet } from './client'

const EVENTS_API_URL = '/api/v1/events'

export function selectUpcomingEvents(events: PublicEvent[], now: Date, count: number): PublicEvent[] {
  return events
    .filter((event) => new Date(event.endsAt) > now)
    .sort((first, second) => new Date(first.startsAt).getTime() - new Date(second.startsAt).getTime())
    .slice(0, count)
}

export async function fetchUpcomingEvents(count: number): Promise<PublicEvent[]> {
  const events = await apiGet<PublicEvent[]>(EVENTS_API_URL)
  return selectUpcomingEvents(events, new Date(), count)
}
