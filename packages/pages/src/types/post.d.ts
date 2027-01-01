export interface PublicPost {
  id: number
  title: string
  slug: string
  publishedAt: string
  featuredImage: { url: string; highResUrl: string; altText: string } | null
  excerpt: string
}
