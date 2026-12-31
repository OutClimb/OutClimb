import type { ReactNode } from 'react'
import { PageContainer } from './page-container'

type StatusMessageProps = {
  role?: string
  children: ReactNode
}

export function StatusMessage({ role, children }: StatusMessageProps) {
  return (
    <PageContainer className="py-7">
      <p role={role} className="rounded-xl border border-line bg-white p-6 text-ink-soft shadow-card">
        {children}
      </p>
    </PageContainer>
  )
}
