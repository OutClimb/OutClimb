export type CreatePageResponse = Page
export type GetPagesResponse = Array<PageSummary>
export type GetPageResponse = Page
export type UpdatePageResponse = Page

export type PageTheme = 'primary' | 'light' | 'dark'

export type PageLayout =
  | 'one_column'
  | 'two_column_even'
  | 'two_column_even_with_header'
  | 'two_column_narrow_left'
  | 'two_column_narrow_left_with_header'
  | 'two_column_narrow_right'
  | 'two_column_narrow_right_with_header'
  | 'three_column'
  | 'three_column_with_header'
  | 'four_column'
  | 'four_column_with_header'

export type PageBottomDivider = 'flat' | 'wave'

export type PageBlockType =
  | 'rich_text'
  | 'image'
  | 'form'
  | 'latest_posts'
  | 'upcoming_events'
  | 'newsletter_sign_up'
  | 'header'
  | 'hero'

export type PageBlockOptions =
  | { body: string }
  | { altText: string }
  | { count: number }
  | { title: string }
  | { altText: string; body: string; subtitle: string; title: string }
  | Record<string, never>

export interface PageSummary {
  id: number
  name: string
  slug: string
  publishedAt: string | null
}

export interface PageBlock {
  columnIndex: number
  type: PageBlockType
  image: { assetId: number; url: string; highResAssetId: number | null; highResUrl: string } | null
  form: { id: number; slug: string } | null
  options: { body?: string; altText?: string; count?: number; subtitle?: string; title?: string }
}

export interface PageSection {
  theme: PageTheme
  layout: PageLayout
  bottomDivider: PageBottomDivider
  blocks: Array<PageBlock>
  name: string
}

export interface Page extends PageSummary {
  ogTitle: string
  ogDescription: string
  ogImage: { assetId: number; url: string; altText: string } | null
  sections: Array<PageSection>
}

export interface PageBlockRequest {
  columnIndex: number
  type: PageBlockType
  assetId: number | null
  highResAssetId: number | null
  formId: number | null
  options: PageBlockOptions
}

export interface PageSectionRequest {
  theme: PageTheme
  layout: PageLayout
  bottomDivider: PageBottomDivider
  blocks: Array<PageBlockRequest>
  name: string
}

export interface PageRequest {
  name: string
  slug: string
  publishedAt: string | null
  ogTitle: string
  ogDescription: string
  ogImageAssetId: number | null
  ogImageAltText: string
  sections: Array<PageSectionRequest>
}
