import { cn } from 'cn'

type WaveDividerProps = {
  fillClassName: string
  backgroundClassName: string
}

export function WaveDivider({ fillClassName, backgroundClassName }: WaveDividerProps) {
  return (
    <div className={backgroundClassName}>
      <svg
        aria-hidden="true"
        className={cn('-mt-px block h-12 w-full md:h-20', fillClassName)}
        preserveAspectRatio="none"
        viewBox="0 0 2000 190">
        <path d="M0 0 H2000 V104 C1800 133 1650 162 1500 162 C1250 162 750 47 500 47 C350 47 200 75 0 104 Z" />
      </svg>
    </div>
  )
}
