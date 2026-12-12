export type CreatePostResponse = Post
export type GetPostsResponse = Array<Post>
export type GetPostResponse = Post
export type UpdatePostResponse = Post
export type GetPostTagsResponse = Array<string>

export interface PostLink {
  label: string
  url: string
}

export interface PostFeaturedImage {
  assetId: number
  url: string
  highResAssetId: number | null
  highResUrl: string
  altText: string
}

export interface Post {
  id: number
  title: string
  slug: string
  authoredBy: string | null
  publishedAt: string | null
  featuredImage: PostFeaturedImage | null
  excerpt: string
  body: string
  tags: Array<string>
  links: Array<PostLink>
}

export interface PostRequest {
  title: string
  slug: string
  authoredBy: string | null
  publishedAt: string | null
  featuredImageAssetId: number | null
  featuredImageHighResAssetId: number | null
  featuredImageAltText: string
  excerpt: string
  body: string
  tags: Array<string>
  links: Array<PostLink>
}
