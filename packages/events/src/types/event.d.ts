export interface EventFeaturedImage {
  assetId: number
  url: string
  highResAssetId: number | null
  highResUrl: string
  altText: string
}

export interface EventLink {
  label: string
  url: string
}

export interface PublicEvent {
  id: number
  title: string
  slug: string
  startsAt: string
  endsAt: string
  locationId: number | null
  locationName: string
  address: string
  city: string
  state: string
  zip: string
  featuredImage: EventFeaturedImage | null
  excerpt: string
  body: string
  tags: string[]
  links: EventLink[]
}
