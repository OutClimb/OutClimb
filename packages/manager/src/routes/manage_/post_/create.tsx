'use client'

import authGuard from '@/lib/auth-guard'
import { Content } from '@/components/content'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { createPost } from '@/api/post'
import { Header } from '@/components/header'
import permissionGuard from '@/lib/permission-guard'
import { PostEditor } from '@/components/post/post-editor'
import { UnauthorizedError } from '@/errors/unauthorized'
import usePostStore from '@/stores/post'
import useSelfStore, { READ_PERMISSION, WRITE_PERMISSION } from '@/stores/self'
import type { PostRequest } from '@/types/post'

export const Route = createFileRoute('/manage_/post_/create')({
  component: CreatePost,
  head: () => ({
    meta: [{ title: 'Create Post | OutClimb Management' }],
  }),
  beforeLoad: ({ context, location }) =>
    Promise.all([
      authGuard(context, location),
      permissionGuard(context, 'post', WRITE_PERMISSION),
      permissionGuard(context, 'asset', READ_PERMISSION),
    ]),
})

function CreatePost() {
  const navigate = useNavigate()
  const { token } = useSelfStore()
  const { populateSingle } = usePostStore()

  const handleSave = async (request: PostRequest) => {
    try {
      const post = await createPost(token ?? '', request)
      populateSingle(post)
      navigate({ to: '/manage/post' })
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
      <Header backTo="/manage/post">Create Post</Header>
      <Content>
        <PostEditor onSave={handleSave} submitLabel="Create" submitLoadingLabel="Creating..." />
      </Content>
    </>
  )
}
