import { cn } from 'cn'
import type { ReactNode } from 'react'

type PageContainerProps = {
  className?: string
  children?: ReactNode
}

export function PageContainer({ className, children }: PageContainerProps) {
  return <div className={cn('mx-auto w-full max-w-[1240px] px-4 md:px-6', className)}>{children}</div>
}
