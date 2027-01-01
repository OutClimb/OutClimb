import type { ReactNode } from 'react'

export function FormMessage({ children }: { children: ReactNode }) {
  return <p className="text-center text-base whitespace-pre-line">{children}</p>
}
