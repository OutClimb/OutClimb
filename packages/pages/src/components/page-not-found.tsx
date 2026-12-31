import { SiteNotFound } from '@outclimb/site/site-not-found'
import { PageContainer } from './page-container'

export function PageNotFound() {
  return (
    <PageContainer className="pt-7 pb-14 md:pb-22">
      <SiteNotFound />
    </PageContainer>
  )
}
