'use client'

import authGuard from '@/lib/auth-guard'
import { Content } from '@/components/content'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { fetchPage, updatePage } from '@/api/page'
import { Header } from '@/components/header'
import { PanelsTopLeft } from 'lucide-react'
import permissionGuard from '@/lib/permission-guard'
import { PageEditor } from '@/components/page/page-editor'
import { Spinner } from '@/components/ui/spinner'
import { UnauthorizedError } from '@/errors/unauthorized'
import { useEffect, useState } from 'react'
import usePageStore from '@/stores/page'
import useSelfStore, { READ_PERMISSION, WRITE_PERMISSION } from '@/stores/self'
import type { Page, PageRequest } from '@/types/page'

export const Route = createFileRoute('/manage_/page_/$id/edit')({
  component: EditPage,
  head: () => ({
    meta: [{ title: 'Edit Page | OutClimb Management' }],
  }),
  beforeLoad: ({ context, location }) =>
    Promise.all([
      authGuard(context, location),
      permissionGuard(context, 'page', WRITE_PERMISSION),
      permissionGuard(context, 'asset', READ_PERMISSION),
    ]),
})

function EditPage() {
  const { id: idParam } = Route.useParams()
  const id = Number(idParam)
  const navigate = useNavigate()
  const { token } = useSelfStore()
  const { populateSingle } = usePageStore()

  const [page, setPage] = useState<Page | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const loadPage = async () => {
      setIsLoading(true)
      try {
        const fetched = await fetchPage(token ?? '', id)
        populateSingle(fetched)
        setPage(fetched)
      } catch (error) {
        if (error instanceof UnauthorizedError) {
          navigate({ to: '/manage/login' })
        }
      } finally {
        setIsLoading(false)
      }
    }
    loadPage()
  }, [id, token, populateSingle, navigate])

  const handleSave = async (request: PageRequest) => {
    if (!page) return
    try {
      const updated = await updatePage(token ?? '', page.id, request)
      populateSingle(updated)
      navigate({ to: '/manage/page' })
    } catch (error) {
      if (error instanceof UnauthorizedError) {
        navigate({ to: '/manage/login' })
        return
      }
      throw error
    }
  }

  return (
    <>
      <Header isLoading={isLoading} backTo="/manage/page">
        Edit Page
      </Header>

      <Content>
        {isLoading && (
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <Spinner />
              </EmptyMedia>
              <EmptyTitle>Loading...</EmptyTitle>
            </EmptyHeader>
          </Empty>
        )}

        {!isLoading && !page && (
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <PanelsTopLeft />
              </EmptyMedia>
              <EmptyTitle>Page not found</EmptyTitle>
            </EmptyHeader>
          </Empty>
        )}

        {page && (
          <PageEditor initialPage={page} onSave={handleSave} submitLabel="Save" submitLoadingLabel="Saving..." />
        )}
      </Content>
    </>
  )
}
