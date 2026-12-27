'use client'

import authGuard from '@/lib/auth-guard'
import { Content } from '@/components/content'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { fetchNavigation, updateNavigation } from '@/api/navigation'
import { Header } from '@/components/header'
import { Menu } from 'lucide-react'
import { NavigationEditor } from '@/components/navigation-editor'
import permissionGuard from '@/lib/permission-guard'
import { Spinner } from '@/components/ui/spinner'
import { UnauthorizedError } from '@/errors/unauthorized'
import { useEffect, useState } from 'react'
import useSelfStore, { READ_PERMISSION, WRITE_PERMISSION } from '@/stores/self'
import type { Navigation } from '@/types/navigation'

export const Route = createFileRoute('/manage_/navigation')({
  component: SiteNavigation,
  head: () => ({
    meta: [
      {
        title: 'Navigation | OutClimb Management',
      },
    ],
  }),
  beforeLoad: ({ context, location }) =>
    Promise.all([authGuard(context, location), permissionGuard(context, 'navigation', READ_PERMISSION)]),
})

function SiteNavigation() {
  const navigate = useNavigate()
  const { hasPermission, token } = useSelfStore()

  const [navigation, setNavigation] = useState<Navigation | null>(null)
  const [hasLoadFailed, setHasLoadFailed] = useState<boolean>(false)

  useEffect(() => {
    const fetchNavigationFromApi = async () => {
      try {
        setNavigation(await fetchNavigation(token || ''))
      } catch (error) {
        if (error instanceof UnauthorizedError) {
          navigate({ to: '/manage/login' })
        } else {
          setHasLoadFailed(true)
        }
      }
    }

    fetchNavigationFromApi()
  }, [navigate, token])

  const handleSave = async (updatedNavigation: Navigation) => {
    try {
      await updateNavigation(token || '', updatedNavigation)
    } catch (error) {
      if (error instanceof UnauthorizedError) {
        navigate({ to: '/manage/login' })
      }
      throw error
    }
  }

  const isLoading = !navigation && !hasLoadFailed

  return (
    <>
      <Header isLoading={isLoading}>Navigation</Header>

      <Content>
        {!navigation && (
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">{isLoading ? <Spinner /> : <Menu />}</EmptyMedia>
              <EmptyTitle>{isLoading ? 'Loading navigation...' : 'Unable to load navigation'}</EmptyTitle>
            </EmptyHeader>
          </Empty>
        )}

        {navigation && (
          <NavigationEditor
            initialNavigation={navigation}
            canEdit={hasPermission('navigation', WRITE_PERMISSION)}
            onSave={handleSave}
          />
        )}
      </Content>
    </>
  )
}
