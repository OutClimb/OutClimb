import { cn } from 'cn'
import type { PageSection as PageSectionData, PageTheme } from '@/types/page'
import { PageContainer } from './page-container'
import { SectionLayout } from './section-layout'
import { WaveDivider } from './wave-divider'

const THEME_STYLES: Record<PageTheme, { background: string; text: string; fill: string }> = {
  light: { background: 'bg-page', text: 'section-on-light text-ink', fill: 'fill-page' },
  primary: { background: 'bg-brand', text: 'section-on-color text-white', fill: 'fill-brand' },
  dark: { background: 'bg-neutral-800', text: 'section-on-color text-white', fill: 'fill-neutral-800' },
}

type PageSectionProps = {
  section: PageSectionData
  followingTheme?: PageTheme
}

export function PageSection({ section, followingTheme }: PageSectionProps) {
  const themeStyle = THEME_STYLES[section.theme]
  const isLast = followingTheme === undefined

  return (
    <section className={cn(isLast && 'flex flex-1 flex-col')}>
      <div className={cn(themeStyle.background, themeStyle.text, isLast && 'flex-1')}>
        <PageContainer className="py-12 md:py-16">
          <SectionLayout section={section} />
        </PageContainer>
      </div>
      {followingTheme === undefined ? (
        <FooterUnderlay backgroundClassName={themeStyle.background} />
      ) : (
        section.bottomDivider === 'wave' && (
          <WaveDivider fillClassName={themeStyle.fill} backgroundClassName={THEME_STYLES[followingTheme].background} />
        )
      )}
    </section>
  )
}

// The top of the footer's wave is transparent. This sits behind it, without adding height,
// so that the final section's colour shows through.
function FooterUnderlay({ backgroundClassName }: { backgroundClassName: string }) {
  return <div aria-hidden="true" className={cn('-mb-12 h-12 md:-mb-20 md:h-20', backgroundClassName)} />
}
