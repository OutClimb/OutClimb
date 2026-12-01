import type { ReactNode } from 'react'
import { DonateHero, DonateInfo } from '@/components/donate-intro'

interface DonatePageLayoutProps {
  children: ReactNode
}

export function DonatePageLayout({ children }: DonatePageLayoutProps) {
  return (
    <>
      <DonateHero />
      <div className="lg:col-start-1 lg:row-start-2">
        <DonateInfo />
      </div>
      <div className="lg:col-start-2 lg:row-span-2 lg:row-start-1">{children}</div>
    </>
  )
}
