const DEFAULT_HERO_TITLE = 'Events'

export function EventsHero({ title = DEFAULT_HERO_TITLE }: { title?: string }) {
  return (
    <section className="grid items-start gap-5 pb-8 md:gap-8 md:pt-7 lg:grid-cols-2">
      <div className="flex flex-col gap-3.5">
        <h1 className="text-[1.875rem] leading-[1.15] font-extrabold tracking-tight text-ink md:text-5xl lg:text-[3.2rem]">
          {title}
        </h1>
        <span className="text-lg font-semibold text-brand">Climb with us</span>
        <p className="max-w-[560px] text-lg leading-[1.6] text-ink-soft">
          Meetups at climbing gyms all over the Twin Cities. Every events is beginner friendly — no experience or gear
          needed.
        </p>
      </div>
      <img
        src="/images/list.jpg"
        srcSet="/images/list.jpg 1x, /images/list@2x.jpg 2x"
        alt="Climbers at an OutClimb gym meetup"
        className="h-45 w-full rounded-2xl bg-tint object-cover md:h-60 lg:h-65"
      />
    </section>
  )
}
