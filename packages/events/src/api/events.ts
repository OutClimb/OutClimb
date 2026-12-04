import type { PublicEvent } from '@/types/event'
import { apiGet } from './client'

export function selectUpcomingEvents(events: PublicEvent[], now: Date): PublicEvent[] {
  return events
    .filter((event) => new Date(event.endsAt) > now)
    .sort((first, second) => new Date(first.startsAt).getTime() - new Date(second.startsAt).getTime())
}

export async function fetchUpcomingEvents(): Promise<PublicEvent[]> {
  const events = await apiGet<PublicEvent[]>('/api/v1/events')
  return selectUpcomingEvents(events, new Date())
}
