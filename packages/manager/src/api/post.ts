import type {
  CreatePostResponse,
  GetPostResponse,
  GetPostTagsResponse,
  GetPostsResponse,
  PostRequest,
  UpdatePostResponse,
} from '@/types/post'
import { apiFetch } from './client'

export async function createPost(token: string, post: PostRequest): Promise<CreatePostResponse> {
  return apiFetch<CreatePostResponse>(token, 'POST', '/api/v1/post', post)
}

export async function fetchPost(token: string, id: number): Promise<GetPostResponse> {
  return apiFetch<GetPostResponse>(token, 'GET', `/api/v1/post/${id}`)
}

export async function fetchPostTags(token: string): Promise<GetPostTagsResponse> {
  return apiFetch<GetPostTagsResponse>(token, 'GET', '/api/v1/post/tags')
}

export async function fetchPosts(token: string): Promise<GetPostsResponse> {
  return apiFetch<GetPostsResponse>(token, 'GET', '/api/v1/post')
}

export async function removePost(token: string, id: number): Promise<boolean> {
  await apiFetch(token, 'DELETE', `/api/v1/post/${id}`)
  return true
}

export async function updatePost(token: string, id: number, post: PostRequest): Promise<UpdatePostResponse> {
  return apiFetch<UpdatePostResponse>(token, 'PUT', `/api/v1/post/${id}`, post)
}
