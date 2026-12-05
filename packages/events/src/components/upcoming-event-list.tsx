import { useState } from 'react'
import type { PublicEvent } from '@/types/event'
import { AreaFilter } from '@/components/area-filter'
import { EventMonthGroup } from '@/components/event-month-group'
import { EventsSidebar } from '@/components/events-sidebar'
import { filterEventsByArea, formatUpcomingMeetupCount, groupEventsByMonth, type Area } from '@/lib/event-list'

const STATUS_MESSAGE_CLASS = 'rounded-xl border border-line bg-white p-6 text-ink-soft shadow-card'

export function UpcomingEventList({ upcomingEvents }: { upcomingEvents: PublicEvent[] }) {
  const [selectedArea, setSelectedArea] = useState<Area>('all')

  const visibleEvents = filterEventsByArea(upcomingEvents, selectedArea)
  const monthGroups = groupEventsByMonth(visibleEvents)
  const nextUpEventId = visibleEvents[0]?.id

  return (
    <>
      <section className="flex flex-wrap items-center justify-between gap-4 pb-6">
        <AreaFilter selectedArea={selectedArea} onSelectArea={setSelectedArea} />
        <span className="text-sm text-ink-muted">{formatUpcomingMeetupCount(visibleEvents.length)}</span>
      </section>

      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="flex flex-col gap-9">
          {monthGroups.length > 0 ? (
            monthGroups.map((group) => (
              <EventMonthGroup key={group.label} group={group} nextUpEventId={nextUpEventId} />
            ))
          ) : (
            <p className={STATUS_MESSAGE_CLASS}>No upcoming meetups here yet. Check back soon!</p>
          )}
        </div>
        <EventsSidebar />
      </div>
    </>
  )
}
