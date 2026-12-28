'use client'

import authGuard from '@/lib/auth-guard'
import { Button } from '@/components/ui/button'
import { PanelsTopLeft, Plus } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Content } from '@/components/content'
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { DeleteDialog } from '@/components/delete-dialog'
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { PagesTable } from '@/components/page/pages-table'
import { fetchPages, removePage } from '@/api/page'
import { Header } from '@/components/header'
import permissionGuard from '@/lib/permission-guard'
import { Spinner } from '@/components/ui/spinner'
import { UnauthorizedError } from '@/errors/unauthorized'
import { useCrudDialogs } from '@/lib/use-crud-dialogs'
import { useEffect, useState } from 'react'
import usePageStore from '@/stores/page'
import useSelfStore, { READ_PERMISSION, WRITE_PERMISSION } from '@/stores/self'

export const Route = createFileRoute('/manage_/page')({
  component: Pages,
  head: () => ({
    meta: [
      {
        title: 'Pages | OutClimb Management',
      },
    ],
  }),
  beforeLoad: ({ context, location }) =>
    Promise.all([authGuard(context, location), permissionGuard(context, 'page', READ_PERMISSION)]),
})

function Pages() {
  const navigate = useNavigate()
  const { hasPermission, token } = useSelfStore()
  const { isEmpty, list, populate, remove } = usePageStore()

  const [isHydrated, setIsHydrated] = useState<boolean>(false)
  const [isLoading, setIsLoading] = useState<boolean>(false)
  const { selectedId, isDeleteDialogOpen, handleDelete, handleDeleteDialogOpenChange } = useCrudDialogs()

  useEffect(() => {
    const fetchPagesFromApi = async () => {
      setIsLoading(true)

      try {
        const pages = await fetchPages(token || '')
        populate(pages)
      } catch (error) {
        if (error instanceof UnauthorizedError) {
          navigate({ to: '/manage/login' })
        } else {
          // Display error
        }
      } finally {
        setIsHydrated(true)
        setIsLoading(false)
      }
    }

    if (!isHydrated) {
      fetchPagesFromApi()
    }
  })

  const canWritePages = hasPermission('page', WRITE_PERMISSION) && hasPermission('asset', READ_PERMISSION)

  return (
    <>
      <Header
        isLoading={isLoading}
        actions={
          canWritePages && (
            <Button asChild disabled={isLoading}>
              <Link to="/manage/page/create">
                <Plus />
                Create Page
              </Link>
            </Button>
          )
        }>
        Pages
      </Header>

      <Content>
        <Card className="p-0">
          <CardContent className="p-0">
            {isLoading && (
              <Empty>
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <Spinner />
                  </EmptyMedia>
                  <EmptyTitle>Loading pages...</EmptyTitle>
                </EmptyHeader>
              </Empty>
            )}

            {!isLoading && isEmpty() && (
              <Empty>
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <PanelsTopLeft />
                  </EmptyMedia>
                  <EmptyTitle>No pages added</EmptyTitle>
                </EmptyHeader>
              </Empty>
            )}

            {!isLoading && !isEmpty() && (
              <PagesTable
                data={list()}
                canDelete={hasPermission('page', WRITE_PERMISSION)}
                canEdit={canWritePages}
                onDelete={handleDelete}
              />
            )}
          </CardContent>
        </Card>
      </Content>

      {hasPermission('page', WRITE_PERMISSION) && (
        <DeleteDialog
          id={selectedId}
          open={isDeleteDialogOpen}
          onOpenChange={handleDeleteDialogOpenChange}
          label="page"
          deleteFn={removePage}
          removeFromStore={remove}
        />
      )}
    </>
  )
}
