import { formatInTimezone, parseInTimezone } from '@/lib/timezone'
import type {
  Page,
  PageBlock,
  PageBlockOptions,
  PageBlockRequest,
  PageBlockType,
  PageBottomDivider,
  PageLayout,
  PageRequest,
  PageSection,
  PageSectionRequest,
  PageSummary,
  PageTheme,
} from '@/types/page'

export const HOMEPAGE_SLUG = ''
export const MIN_BLOCK_ITEM_COUNT = 1
export const MAX_BLOCK_ITEM_COUNT = 12
export const NO_BLOCK_TYPE = 'none'

const MAX_SLUG_LENGTH = 255
const DEFAULT_BLOCK_ITEM_COUNT = 3
const DATETIME_LOCAL_FORMAT = "yyyy-MM-dd'T'HH:mm"
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*(?:\/[a-z0-9]+(?:-[a-z0-9]+)*)*$/
const RESERVED_SLUG_SEGMENTS = ['api', 'assets', 'b', 'blog', 'donate', 'events', 'form', 'ics', 'manage', 'rss']
const REQUIRED_FIELD_MESSAGE = 'Please fill in this field'

export const PAGE_THEME_LABELS: Record<PageTheme, string> = {
  primary: 'Primary',
  light: 'Light',
  dark: 'Dark',
}

export const PAGE_LAYOUT_LABELS: Record<PageLayout, string> = {
  one_column: 'One column',
  two_column_even: 'Two columns, even',
  two_column_even_with_header: 'Two columns, even, with a header above',
  two_column_narrow_left: 'Two columns, narrow left',
  two_column_narrow_left_with_header: 'Two columns, narrow left, with a header above',
  two_column_narrow_right: 'Two columns, narrow right',
  two_column_narrow_right_with_header: 'Two columns, narrow right, with a header above',
  three_column: 'Three columns',
  three_column_with_header: 'Three columns with a header above',
  four_column: 'Four columns',
  four_column_with_header: 'Four columns with a header above',
}

export const PAGE_BOTTOM_DIVIDER_LABELS: Record<PageBottomDivider, string> = {
  flat: 'Flat',
  wave: 'Wave',
}

export const PAGE_BLOCK_TYPE_LABELS: Record<PageBlockType, string> = {
  form: 'Form',
  header: 'Header',
  hero: 'Hero',
  image: 'Image',
  latest_posts: 'Latest blog posts',
  newsletter_sign_up: 'Newsletter sign up',
  rich_text: 'Rich text',
  upcoming_events: 'Upcoming events',
}

const HEADER_LAYOUT_SUFFIX = '_with_header'

const PAGE_LAYOUT_COLUMN_COUNTS: Record<PageLayout, number> = {
  one_column: 1,
  two_column_even: 2,
  two_column_even_with_header: 3,
  two_column_narrow_left: 2,
  two_column_narrow_left_with_header: 3,
  two_column_narrow_right: 2,
  two_column_narrow_right_with_header: 3,
  three_column: 3,
  three_column_with_header: 4,
  four_column: 4,
  four_column_with_header: 5,
}

const MAX_COLUMN_COUNT = Math.max(...Object.values(PAGE_LAYOUT_COLUMN_COUNTS))

export type PublishMode = 'draft' | 'publish'

export interface BlockDraft {
  type: PageBlockType | typeof NO_BLOCK_TYPE
  body: string
  assetId: number | null
  highResAssetId: number | null
  altText: string
  formId: number | null
  formSlug: string
  itemCount: string
  title: string
  subtitle: string
}

export interface SectionDraft {
  key: string
  name: string
  theme: PageTheme
  layout: PageLayout
  bottomDivider: PageBottomDivider
  columns: Array<BlockDraft>
}

export interface PageDraft {
  name: string
  slug: string
  publishMode: PublishMode
  publishedAt: string
  ogTitle: string
  ogDescription: string
  ogImageAssetId: number | null
  ogImageAltText: string
  sections: Array<SectionDraft>
}

export interface PageErrors {
  name: string
  slug: string
  publishedAt: string
  ogImageAltText: string
  blocks: Record<string, string>
}

export const NO_PAGE_ERRORS: PageErrors = { name: '', slug: '', publishedAt: '', ogImageAltText: '', blocks: {} }

let createdSectionCount = 0

function createSectionKey(): string {
  createdSectionCount += 1
  return `section-${createdSectionCount}`
}

function createEmptyBlock(): BlockDraft {
  return {
    type: NO_BLOCK_TYPE,
    body: '',
    assetId: null,
    highResAssetId: null,
    altText: '',
    formId: null,
    formSlug: '',
    itemCount: String(DEFAULT_BLOCK_ITEM_COUNT),
    subtitle: '',
    title: '',
  }
}

export function createEmptySection(): SectionDraft {
  return {
    key: createSectionKey(),
    name: '',
    theme: 'light',
    layout: 'one_column',
    bottomDivider: 'flat',
    columns: Array.from({ length: MAX_COLUMN_COUNT }, createEmptyBlock),
  }
}

export function createEmptyPageDraft(): PageDraft {
  return {
    name: '',
    slug: '',
    publishMode: 'draft',
    publishedAt: '',
    ogTitle: '',
    ogDescription: '',
    ogImageAssetId: null,
    ogImageAltText: '',
    sections: [],
  }
}

function draftFromBlock(block: PageBlock): BlockDraft {
  return {
    ...createEmptyBlock(),
    type: block.type,
    body: block.options.body ?? '',
    altText: block.options.altText ?? '',
    itemCount: String(block.options.count ?? DEFAULT_BLOCK_ITEM_COUNT),
    assetId: block.image?.assetId ?? null,
    highResAssetId: block.image?.highResAssetId ?? null,
    formId: block.form?.id ?? null,
    formSlug: block.form?.slug ?? '',
    title: block.options.title ?? '',
    subtitle: block.options.subtitle ?? '',
  }
}

function draftFromSection(section: PageSection): SectionDraft {
  const draft = createEmptySection()
  for (const block of section.blocks) {
    draft.columns[block.columnIndex] = draftFromBlock(block)
  }

  return {
    ...draft,
    name: section.name ?? '',
    theme: section.theme,
    layout: section.layout,
    bottomDivider: section.bottomDivider,
  }
}

export function draftFromPage(page: Page): PageDraft {
  return {
    name: page.name,
    slug: page.slug,
    publishMode: page.publishedAt === null ? 'draft' : 'publish',
    publishedAt:
      page.publishedAt === null ? '' : formatInTimezone(new Date(page.publishedAt).getTime(), DATETIME_LOCAL_FORMAT),
    ogTitle: page.ogTitle,
    ogDescription: page.ogDescription,
    ogImageAssetId: page.ogImage?.assetId ?? null,
    ogImageAltText: page.ogImage?.altText ?? '',
    sections: page.sections.map(draftFromSection),
  }
}

export function formatPublishDateInput(ms: number): string {
  return formatInTimezone(ms, DATETIME_LOCAL_FORMAT)
}

export function getVisibleColumns(section: SectionDraft): Array<BlockDraft> {
  return section.columns.slice(0, PAGE_LAYOUT_COLUMN_COUNTS[section.layout])
}

export function hasHeaderBlock(layout: PageLayout): boolean {
  return layout.endsWith(HEADER_LAYOUT_SUFFIX)
}

export function allowsHeroAndHeaderBlock(layout: PageLayout): boolean {
  return layout === 'one_column'
}

export function hasHiddenBlocks(section: SectionDraft): boolean {
  return section.columns.slice(PAGE_LAYOUT_COLUMN_COUNTS[section.layout]).some((block) => block.type !== NO_BLOCK_TYPE)
}

export function getSectionTitle(section: SectionDraft, position: number): string {
  return section.name.trim() || `Section ${position + 1}`
}

export function getBlockErrorKey(sectionKey: string, columnIndex: number): string {
  return `${sectionKey}:${columnIndex}`
}

export function moveSection(sections: Array<SectionDraft>, index: number, targetIndex: number): Array<SectionDraft> {
  const isOutOfRange = (i: number) => i < 0 || i >= sections.length
  if (isOutOfRange(index) || isOutOfRange(targetIndex)) return sections

  const reordered = [...sections]
  reordered[index] = sections[targetIndex]
  reordered[targetIndex] = sections[index]
  return reordered
}

export function normalizeSlug(slug: string): string {
  return slug.trim().replace(/^\/+|\/+$/g, '')
}

function findSlugProblem(slug: string, otherPages: Array<PageSummary>): string {
  if (slug === HOMEPAGE_SLUG) return REQUIRED_FIELD_MESSAGE
  if (slug.length > MAX_SLUG_LENGTH) return `Slug cannot be longer than ${MAX_SLUG_LENGTH} characters`
  if (!SLUG_PATTERN.test(slug)) {
    return 'Use lowercase letters, numbers, and dashes, with slashes between segments'
  }

  const [firstSegment] = slug.split('/')
  if (RESERVED_SLUG_SEGMENTS.includes(firstSegment)) return `Slug cannot start with "${firstSegment}"`
  if (otherPages.some((page) => page.slug === slug)) return 'Slug is already in use by another page'

  return ''
}

function findPublishDateProblem(draft: PageDraft, isHomepage: boolean, now: Date): string {
  if (draft.publishMode !== 'publish') return ''

  const publishedAtMs = parseInTimezone(draft.publishedAt)
  if (publishedAtMs === null) return REQUIRED_FIELD_MESSAGE
  if (isHomepage && publishedAtMs > now.getTime()) return 'The homepage cannot be scheduled for the future'

  return ''
}

function findBlockProblem(block: BlockDraft, layout: PageLayout): string {
  switch (block.type) {
    case 'rich_text':
      return block.body.trim() ? '' : 'Please add some text'
    case 'image':
      return block.assetId === null ? 'Please select an image' : ''
    case 'form':
      return block.formId === null ? 'Please select a form' : ''
    case 'latest_posts':
    case 'upcoming_events': {
      if (!block.title.trim()) return 'Please provide a title'
      const count = Number(block.itemCount)
      const isAllowed = Number.isInteger(count) && count >= MIN_BLOCK_ITEM_COUNT && count <= MAX_BLOCK_ITEM_COUNT
      return isAllowed ? '' : `Enter a number from ${MIN_BLOCK_ITEM_COUNT} to ${MAX_BLOCK_ITEM_COUNT}`
    }
    case 'header':
      if (!allowsHeroAndHeaderBlock(layout)) return 'A header can only be used in a one column section'
      if (block.assetId === null) return 'Please select an image'
      return block.title.trim() ? '' : 'Please provide a title'
    case 'hero':
      if (!allowsHeroAndHeaderBlock(layout)) return 'A hero can only be used in a one column section'
      if (block.assetId === null) return 'Please select an image'
      return block.title.trim() ? '' : 'Please provide a title'
    default:
      return ''
  }
}

function findBlockProblems(sections: Array<SectionDraft>): Record<string, string> {
  const problems: Record<string, string> = {}
  for (const section of sections) {
    getVisibleColumns(section).forEach((block, columnIndex) => {
      const problem = findBlockProblem(block, section.layout)
      if (problem) problems[getBlockErrorKey(section.key, columnIndex)] = problem
    })
  }

  return problems
}

export function validatePageDraft(
  draft: PageDraft,
  { isHomepage, otherPages, now }: { isHomepage: boolean; otherPages: Array<PageSummary>; now: Date },
): PageErrors {
  const needsAltText = draft.ogImageAssetId !== null && !draft.ogImageAltText.trim()

  return {
    name: draft.name.trim() ? '' : REQUIRED_FIELD_MESSAGE,
    slug: isHomepage ? '' : findSlugProblem(normalizeSlug(draft.slug), otherPages),
    publishedAt: findPublishDateProblem(draft, isHomepage, now),
    ogImageAltText: needsAltText ? REQUIRED_FIELD_MESSAGE : '',
    blocks: findBlockProblems(draft.sections),
  }
}

export function hasPageErrors({ blocks, ...fieldErrors }: PageErrors): boolean {
  return Object.values(fieldErrors).some(Boolean) || Object.keys(blocks).length > 0
}

function buildBlockOptions(type: PageBlockType, block: BlockDraft): PageBlockOptions {
  switch (type) {
    case 'rich_text':
      return { body: block.body.trim() }
    case 'image':
      return { altText: block.altText.trim() }
    case 'latest_posts':
    case 'upcoming_events':
      return { count: Number(block.itemCount), subtitle: block.subtitle.trim(), title: block.title.trim() }
    case 'form':
    case 'newsletter_sign_up':
      return {}
    case 'header':
      return {
        altText: block.altText.trim(),
        body: block.body.trim(),
        subtitle: block.subtitle.trim(),
        title: block.title.trim(),
      }
    case 'hero':
      return { title: block.title.trim() }
  }
}

function buildSectionRequest(section: SectionDraft): PageSectionRequest {
  const blocks: Array<PageBlockRequest> = []
  getVisibleColumns(section).forEach((block, columnIndex) => {
    if (block.type === NO_BLOCK_TYPE) return

    const hasImage = block.type === 'image' || block.type === 'header' || block.type === 'hero'
    blocks.push({
      columnIndex,
      type: block.type,
      assetId: hasImage ? block.assetId : null,
      highResAssetId: hasImage ? block.highResAssetId : null,
      formId: block.type === 'form' ? block.formId : null,
      options: buildBlockOptions(block.type, block),
    })
  })

  return {
    name: section.name.trim(),
    theme: section.theme,
    layout: section.layout,
    bottomDivider: section.bottomDivider,
    blocks,
  }
}

export function buildPageRequest(draft: PageDraft): PageRequest {
  const publishedAtMs = draft.publishMode === 'publish' ? parseInTimezone(draft.publishedAt) : null
  const hasOgImage = draft.ogImageAssetId !== null

  return {
    name: draft.name.trim(),
    slug: normalizeSlug(draft.slug),
    publishedAt: publishedAtMs === null ? null : new Date(publishedAtMs).toISOString(),
    ogTitle: draft.ogTitle.trim(),
    ogDescription: draft.ogDescription.trim(),
    ogImageAssetId: draft.ogImageAssetId,
    ogImageAltText: hasOgImage ? draft.ogImageAltText.trim() : '',
    sections: draft.sections.map(buildSectionRequest),
  }
}
