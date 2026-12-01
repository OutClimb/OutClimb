import type { ReactNode } from 'react'
import { DonateHero, DonateInfo } from '@/components/donate-intro'

interface DonatePageLayoutProps {
  children: ReactNode
}

export function DonatePageLayout({ children }: DonatePageLayoutProps) {
  return (
    <div className="grid items-start gap-7 lg:grid-cols-2 lg:gap-x-12 lg:gap-y-8">
      <DonateHero />
      <div className="lg:col-start-1 lg:row-start-2">
        <DonateInfo />
      </div>
      <div className="lg:col-start-2 lg:row-span-2 lg:row-start-1">{children}</div>
    </div>
  )
}
