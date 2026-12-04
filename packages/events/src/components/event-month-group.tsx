import { EventCard } from '@/components/event-card'
import { formatMeetupCount, type EventMonthGroup as EventMonthGroupData } from '@/lib/event-list'

interface EventMonthGroupProps {
  group: EventMonthGroupData
  nextUpEventId: number | undefined
}

export function EventMonthGroup({ group, nextUpEventId }: EventMonthGroupProps) {
  return (
    <section className="flex flex-col gap-3.5">
      <h2 className="flex items-baseline gap-2.5 text-[22px] font-bold tracking-[-0.01em] text-ink">
        {group.label}
        <span className="text-sm font-medium tracking-normal text-ink-muted">
          {formatMeetupCount(group.events.length)}
        </span>
      </h2>
      <div className="flex flex-col gap-3">
        {group.events.map((event) => (
          <EventCard key={event.id} event={event} isNextUp={event.id === nextUpEventId} />
        ))}
      </div>
    </section>
  )
}
