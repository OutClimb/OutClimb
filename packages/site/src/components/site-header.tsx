import { useState } from 'react'
import { cn } from 'cn'
import { HandHeart, Menu, X } from 'lucide-react'
import { isSameUrl, readNavigation } from '../lib/navigation'
import { DONATE_URL, HOME_URL } from '../lib/site-links'
import { SiteLogo } from './site-logo'

const NAVIGATION_LINK_CLASS = 'rounded-lg px-3 py-2.5 text-sm font-medium'
const INACTIVE_NAVIGATION_LINK_CLASS = 'text-ink hover:bg-track'
const ACTIVE_NAVIGATION_LINK_CLASS = 'bg-tint-soft text-tint-ink'

type SiteHeaderProps = {
  activeUrl?: string
}

type NavigationLinksProps = {
  activeUrl?: string
}

function NavigationLinks({ activeUrl }: NavigationLinksProps) {
  return readNavigation().header.map((link, index) => {
    const isActive = activeUrl !== undefined && isSameUrl(link.url, activeUrl)
    return (
      <a
        key={index}
        href={link.url}
        aria-current={isActive ? 'page' : undefined}
        className={cn(NAVIGATION_LINK_CLASS, isActive ? ACTIVE_NAVIGATION_LINK_CLASS : INACTIVE_NAVIGATION_LINK_CLASS)}>
        {link.label}
      </a>
    )
  })
}

export function SiteHeader({ activeUrl }: SiteHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <header className="sticky top-0 z-50 border-b border-[#e2e1ee] bg-page text-ink">
      <nav className="mx-auto flex max-w-[1240px] items-center gap-x-6 gap-y-3 px-6 py-3.5">
        <a href={HOME_URL} className="mr-auto">
          <SiteLogo className="h-9 w-auto md:h-10" />
        </a>

        <div className="hidden items-center gap-0.5 md:flex">
          <NavigationLinks activeUrl={activeUrl} />
        </div>

        <a
          href={DONATE_URL}
          className="flex h-10 items-center gap-2 rounded-[10px] bg-brand px-3.5 text-sm font-medium text-white shadow-xs md:px-[18px]">
          <HandHeart aria-hidden="true" className="size-4" />
          Donate
        </a>

        <button
          type="button"
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
          className="flex size-10 items-center justify-center rounded-[10px] border border-[#e2e1ee] bg-white shadow-xs md:hidden">
          {menuOpen ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
      </nav>

      <div
        inert={!menuOpen}
        className={cn(
          'grid transition-[grid-template-rows,opacity] duration-200 ease-out motion-reduce:transition-none md:hidden',
          menuOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
        )}>
        <div className="overflow-hidden">
          <div className="flex flex-col gap-0.5 border-t border-[#e2e1ee] px-4 py-2">
            <NavigationLinks activeUrl={activeUrl} />
          </div>
        </div>
      </div>
    </header>
  )
}
