import type { PublicEvent } from '@/types/event'
import { filterEventsByTag, findTagLabel } from '@/lib/event-list'
import { apiGet } from './client'

const EVENTS_URL = '/api/v1/events'

export interface TagEventList {
  tag: string
  upcomingEvents: PublicEvent[]
}

export function selectUpcomingEvents(events: PublicEvent[], now: Date): PublicEvent[] {
  return events
    .filter((event) => new Date(event.endsAt) > now)
    .sort((first, second) => new Date(first.startsAt).getTime() - new Date(second.startsAt).getTime())
}

export async function fetchUpcomingEvents(): Promise<PublicEvent[]> {
  const events = await apiGet<PublicEvent[]>(EVENTS_URL)
  return selectUpcomingEvents(events, new Date())
}

export async function fetchUpcomingEventsForTag(tag: string): Promise<TagEventList> {
  const upcomingEvents = await fetchUpcomingEvents()
  const taggedEvents = filterEventsByTag(upcomingEvents, tag)
  return { tag: findTagLabel(taggedEvents, tag), upcomingEvents: taggedEvents }
}

export async function fetchEventDetail(slug: string): Promise<PublicEvent> {
  return apiGet<PublicEvent>(`${EVENTS_URL}/${encodeURI(slug)}`)
}
