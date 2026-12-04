import { cn } from 'cn'
import { AREA_LABELS, AREAS, type Area } from '@/lib/event-list'

interface AreaFilterProps {
  selectedArea: Area
  onSelectArea: (area: Area) => void
}

export function AreaFilter({ selectedArea, onSelectArea }: AreaFilterProps) {
  return (
    <div
      role="group"
      aria-label="Filter by area"
      className="grid w-full grid-cols-2 gap-1 rounded-lg bg-track p-1 md:flex md:w-auto">
      {AREAS.map((area) => {
        const isSelected = area === selectedArea
        return (
          <button
            key={area}
            type="button"
            aria-pressed={isSelected}
            onClick={() => onSelectArea(area)}
            className={cn(
              'h-9 rounded-md border border-transparent px-3.5 text-sm font-medium',
              isSelected ? 'bg-white text-ink shadow-segment' : 'text-segment-ink hover:text-ink',
            )}>
            {AREA_LABELS[area]}
          </button>
        )
      })}
    </div>
  )
}
