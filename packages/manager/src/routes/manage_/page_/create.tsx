'use client'

import authGuard from '@/lib/auth-guard'
import { Content } from '@/components/content'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { createPage } from '@/api/page'
import { Header } from '@/components/header'
import permissionGuard from '@/lib/permission-guard'
import { PageEditor } from '@/components/page/page-editor'
import { UnauthorizedError } from '@/errors/unauthorized'
import usePageStore from '@/stores/page'
import useSelfStore, { READ_PERMISSION, WRITE_PERMISSION } from '@/stores/self'
import type { PageRequest } from '@/types/page'

export const Route = createFileRoute('/manage_/page_/create')({
  component: CreatePage,
  head: () => ({
    meta: [{ title: 'Create Page | OutClimb Management' }],
  }),
  beforeLoad: ({ context, location }) =>
    Promise.all([
      authGuard(context, location),
      permissionGuard(context, 'page', WRITE_PERMISSION),
      permissionGuard(context, 'asset', READ_PERMISSION),
    ]),
})

function CreatePage() {
  const navigate = useNavigate()
  const { token } = useSelfStore()
  const { populateSingle } = usePageStore()

  const handleSave = async (request: PageRequest) => {
    try {
      const page = await createPage(token ?? '', request)
      populateSingle(page)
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
      <Header backTo="/manage/page">Create Page</Header>
      <Content>
        <PageEditor onSave={handleSave} submitLabel="Create" submitLoadingLabel="Creating..." />
      </Content>
    </>
  )
}
