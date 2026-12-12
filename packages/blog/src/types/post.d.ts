export interface PostFeaturedImage {
  assetId: number
  url: string
  highResAssetId: number | null
  highResUrl: string
  altText: string
}

export interface PostLink {
  label: string
  url: string
}

export interface PublicPost {
  id: number
  title: string
  slug: string
  authoredBy: string | null
  publishedAt: string
  featuredImage: PostFeaturedImage | null
  excerpt: string
  body: string
  tags: string[]
  links: PostLink[]
}
