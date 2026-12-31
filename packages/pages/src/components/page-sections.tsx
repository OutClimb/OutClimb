import type { PageSection as PageSectionData } from '@/types/page'
import { PageSection } from './page-section'

export function PageSections({ sections }: { sections: Array<PageSectionData> }) {
  return sections.map((section, index) => (
    <PageSection key={index} section={section} followingTheme={sections[index + 1]?.theme} />
  ))
}
