'use client'

import authGuard from '@/lib/auth-guard'
import { Content } from '@/components/content'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { createPost, fetchPost } from '@/api/post'
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { Header } from '@/components/header'
import { Newspaper } from 'lucide-react'
import permissionGuard from '@/lib/permission-guard'
import { PostEditor } from '@/components/post/post-editor'
import { Spinner } from '@/components/ui/spinner'
import { UnauthorizedError } from '@/errors/unauthorized'
import { useEffect, useState } from 'react'
import usePostStore from '@/stores/post'
import useSelfStore, { READ_PERMISSION, WRITE_PERMISSION } from '@/stores/self'
import type { Post, PostRequest } from '@/types/post'

export const Route = createFileRoute('/manage_/post_/$id/duplicate')({
  component: DuplicatePost,
  head: () => ({
    meta: [{ title: 'Duplicate Post | OutClimb Management' }],
  }),
  beforeLoad: ({ context, location }) =>
    Promise.all([
      authGuard(context, location),
      permissionGuard(context, 'post', WRITE_PERMISSION),
      permissionGuard(context, 'asset', READ_PERMISSION),
    ]),
})

function DuplicatePost() {
  const { id: idParam } = Route.useParams()
  const id = Number(idParam)
  const navigate = useNavigate()
  const { token } = useSelfStore()
  const { populateSingle } = usePostStore()

  const [post, setPost] = useState<Post | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const loadPost = async () => {
      setIsLoading(true)
      try {
        const fetched = await fetchPost(token ?? '', id)
        setPost({
          ...fetched,
          title: `${fetched.title} (Copy)`,
          slug: `${fetched.slug}-copy`,
          publishedAt: null,
        })
      } catch (error) {
        if (error instanceof UnauthorizedError) {
          navigate({ to: '/manage/login' })
        }
      } finally {
        setIsLoading(false)
      }
    }
    loadPost()
  }, [id, token, navigate])

  const handleSave = async (request: PostRequest) => {
    try {
      const created = await createPost(token ?? '', request)
      populateSingle(created)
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
      <Header isLoading={isLoading} backTo="/manage/post">
        Duplicate Post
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

        {!isLoading && !post && (
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <Newspaper />
              </EmptyMedia>
              <EmptyTitle>Post not found</EmptyTitle>
            </EmptyHeader>
          </Empty>
        )}

        {post && (
          <PostEditor initialPost={post} onSave={handleSave} submitLabel="Create" submitLoadingLabel="Creating..." />
        )}
      </Content>
    </>
  )
}
