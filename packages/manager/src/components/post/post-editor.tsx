'use client'

import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { fetchAssets } from '@/api/asset'
import { fetchPostTags } from '@/api/post'
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { FormActions } from '@/components/form-actions'
import { hasEventLinkErrors, normalizeEventLink, validateEventLink } from '@/lib/event-link'
import type { EventLinkErrors } from '@/lib/event-link'
import { slugify } from '@/lib/slug'
import { formatInTimezone, parseInTimezone } from '@/lib/timezone'
import { Input } from '@/components/ui/input'
import { LinkInput } from '@/components/event/link-input'
import { MarkdownEditor } from '@/components/markdown-editor'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Spinner } from '@/components/ui/spinner'
import { TagInput } from '@/components/event/tag-input'
import { Textarea } from '@/components/ui/textarea'
import { UnauthorizedError } from '@/errors/unauthorized'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import useAssetStore from '@/stores/asset'
import useSelfStore from '@/stores/self'
import type { Post, PostLink, PostRequest } from '@/types/post'

const REQUIRED_FIELD_MESSAGE = 'Please fill in this field'
const SAVE_FAILED_MESSAGE = 'An error occurred while saving the post. Please try again.'
const NO_FEATURED_IMAGE_VALUE = 'none'
const DATETIME_LOCAL_FORMAT = "yyyy-MM-dd'T'HH:mm"
const IMAGE_FILE_NAME_PATTERN = /\.(jpe?g|png|svg|webp)$/i

type PublishMode = 'draft' | 'publish'

interface EditorData {
  title: string
  slug: string
  authoredBy: string
  publishMode: PublishMode
  publishedAt: string
  featuredImageAssetId: string
  featuredImageHighResAssetId: string
  featuredImageAltText: string
  excerpt: string
  body: string
  tags: Array<string>
  links: Array<PostLink>
}

type EditorTextField = Exclude<keyof EditorData, 'tags' | 'links' | 'publishMode'>

type EditorErrors = Record<EditorTextField, string>

const emptyData: EditorData = {
  title: '',
  slug: '',
  authoredBy: '',
  publishMode: 'draft',
  publishedAt: '',
  featuredImageAssetId: NO_FEATURED_IMAGE_VALUE,
  featuredImageHighResAssetId: NO_FEATURED_IMAGE_VALUE,
  featuredImageAltText: '',
  excerpt: '',
  body: '',
  tags: [],
  links: [],
}

const emptyErrors: EditorErrors = {
  title: '',
  slug: '',
  authoredBy: '',
  publishedAt: '',
  featuredImageAssetId: '',
  featuredImageHighResAssetId: '',
  featuredImageAltText: '',
  excerpt: '',
  body: '',
}

const requiredTextFields: Array<EditorTextField> = ['title', 'slug', 'excerpt', 'body']

function formatForDateTimeInput(ms: number): string {
  return formatInTimezone(ms, DATETIME_LOCAL_FORMAT)
}

function dataFromPost(post: Post): EditorData {
  return {
    title: post.title,
    slug: post.slug,
    authoredBy: post.authoredBy || '',
    publishMode: post.publishedAt === null ? 'draft' : 'publish',
    publishedAt: post.publishedAt === null ? '' : formatForDateTimeInput(new Date(post.publishedAt).getTime()),
    featuredImageAssetId: post.featuredImage === null ? NO_FEATURED_IMAGE_VALUE : String(post.featuredImage.assetId),
    featuredImageHighResAssetId:
      post.featuredImage?.highResAssetId == null ? NO_FEATURED_IMAGE_VALUE : String(post.featuredImage.highResAssetId),
    featuredImageAltText: post.featuredImage?.altText ?? '',
    excerpt: post.excerpt,
    body: post.body,
    tags: post.tags,
    links: post.links,
  }
}

function isPublishing(data: EditorData): boolean {
  return data.publishMode === 'publish'
}

function hasFeaturedImage(data: EditorData): boolean {
  return data.featuredImageAssetId !== NO_FEATURED_IMAGE_VALUE
}

function hasFeaturedImageHighRes(data: EditorData): boolean {
  return hasFeaturedImage(data) && data.featuredImageHighResAssetId !== NO_FEATURED_IMAGE_VALUE
}

function validate(data: EditorData): EditorErrors {
  const errors = { ...emptyErrors }

  for (const key of requiredTextFields) {
    if (!data[key].trim()) {
      errors[key] = REQUIRED_FIELD_MESSAGE
    }
  }

  if (isPublishing(data) && parseInTimezone(data.publishedAt) === null) {
    errors.publishedAt = REQUIRED_FIELD_MESSAGE
  }

  if (hasFeaturedImage(data) && !data.featuredImageAltText.trim()) {
    errors.featuredImageAltText = REQUIRED_FIELD_MESSAGE
  }

  return errors
}

function buildPublishedAt(data: EditorData): string | null {
  const publishedAtMs = parseInTimezone(data.publishedAt)
  if (!isPublishing(data) || publishedAtMs === null) return null
  return new Date(publishedAtMs).toISOString()
}

function buildRequest(data: EditorData): PostRequest {
  const includesFeaturedImage = hasFeaturedImage(data)

  return {
    title: data.title.trim(),
    slug: data.slug.trim(),
    authoredBy: data.authoredBy.trim(),
    publishedAt: buildPublishedAt(data),
    featuredImageAssetId: includesFeaturedImage ? Number(data.featuredImageAssetId) : null,
    featuredImageHighResAssetId: hasFeaturedImageHighRes(data) ? Number(data.featuredImageHighResAssetId) : null,
    featuredImageAltText: includesFeaturedImage ? data.featuredImageAltText.trim() : '',
    excerpt: data.excerpt.trim(),
    body: data.body.trim(),
    tags: data.tags,
    links: data.links.map(normalizeEventLink),
  }
}

interface PostEditorProps {
  initialPost?: Post
  onSave: (request: PostRequest) => Promise<void>
  submitLabel: string
  submitLoadingLabel: string
}

export function PostEditor({ initialPost, onSave, submitLabel, submitLoadingLabel }: PostEditorProps) {
  const navigate = useNavigate()
  const { token } = useSelfStore()
  const { data: assetsById, populate: populateAssets } = useAssetStore()

  const [isLoading, setIsLoading] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [formData, setFormData] = useState<EditorData>(() => (initialPost ? dataFromPost(initialPost) : emptyData))
  const [formErrors, setFormErrors] = useState<EditorErrors>(emptyErrors)
  const [linkErrors, setLinkErrors] = useState<Array<EventLinkErrors>>([])
  const [isSlugManuallyEdited, setIsSlugManuallyEdited] = useState(Boolean(initialPost))
  const [tagSuggestions, setTagSuggestions] = useState<Array<string>>([])

  const imageAssets = useMemo(
    () => Object.values(assetsById).filter((asset) => IMAGE_FILE_NAME_PATTERN.test(asset.fileName)),
    [assetsById],
  )

  useEffect(() => {
    const loadOptions = async () => {
      try {
        const [fetchedAssets, fetchedTags] = await Promise.all([fetchAssets(token ?? ''), fetchPostTags(token ?? '')])
        populateAssets(fetchedAssets)
        setTagSuggestions(fetchedTags)
      } catch (error) {
        if (error instanceof UnauthorizedError) {
          navigate({ to: '/manage/login' })
        }
      }
    }
    loadOptions()
  }, [token, populateAssets, navigate])

  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
  }, [])

  const handleTitleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const title = e.target.value
      setFormData((prev) => ({ ...prev, title, slug: isSlugManuallyEdited ? prev.slug : slugify(title) }))
    },
    [isSlugManuallyEdited],
  )

  const handleSlugChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const slug = e.target.value
    setFormData((prev) => ({ ...prev, slug }))
    setIsSlugManuallyEdited(true)
  }, [])

  const handlePublishModeChange = useCallback((value: string) => {
    const publishMode = value as PublishMode
    setFormData((prev) => ({
      ...prev,
      publishMode,
      publishedAt:
        publishMode === 'publish' && !prev.publishedAt ? formatForDateTimeInput(Date.now()) : prev.publishedAt,
    }))
  }, [])

  const handleBodyChange = useCallback((body: string) => {
    setFormData((prev) => ({ ...prev, body }))
  }, [])

  const handleTagsChange = useCallback((tags: Array<string>) => {
    setFormData((prev) => ({ ...prev, tags }))
  }, [])

  const handleLinksChange = useCallback((links: Array<PostLink>) => {
    setFormData((prev) => ({ ...prev, links }))
    setLinkErrors([])
  }, [])

  const handleFeaturedImageChange = useCallback((value: string) => {
    setFormData((prev) => ({ ...prev, featuredImageAssetId: value }))
  }, [])

  const handleFeaturedImageHighResChange = useCallback((value: string) => {
    setFormData((prev) => ({ ...prev, featuredImageHighResAssetId: value }))
  }, [])

  const handleSubmit = useCallback(
    async (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault()

      const errors = validate(formData)
      const nextLinkErrors = formData.links.map(validateEventLink)
      setFormErrors(errors)
      setLinkErrors(nextLinkErrors)
      if (Object.values(errors).some(Boolean) || hasEventLinkErrors(nextLinkErrors)) return

      setIsLoading(true)
      setSaveError('')
      try {
        await onSave(buildRequest(formData))
      } catch {
        setSaveError(SAVE_FAILED_MESSAGE)
      } finally {
        setIsLoading(false)
      }
    },
    [formData, onSave],
  )

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-6">
      {saveError && (
        <Alert variant="destructive">
          <AlertDescription>{saveError}</AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Publishing</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="publishMode">Status</FieldLabel>
              <Select value={formData.publishMode} onValueChange={handlePublishModeChange} disabled={isLoading}>
                <SelectTrigger id="publishMode" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="draft">Draft</SelectItem>
                  <SelectItem value="publish">Publish on date</SelectItem>
                </SelectContent>
              </Select>
            </Field>
            {isPublishing(formData) && (
              <Field>
                <FieldLabel htmlFor="publishedAt">Publish date (Central Time)</FieldLabel>
                <Input
                  id="publishedAt"
                  name="publishedAt"
                  type="datetime-local"
                  value={formData.publishedAt}
                  onChange={handleChange}
                  disabled={isLoading}
                />
                <FieldDescription>A future date schedules the post</FieldDescription>
                <FieldError>{formErrors.publishedAt}</FieldError>
              </Field>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Details</CardTitle>
        </CardHeader>
        <CardContent>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="title">Title</FieldLabel>
              <Input
                id="title"
                name="title"
                type="text"
                value={formData.title}
                onChange={handleTitleChange}
                disabled={isLoading}
              />
              <FieldError>{formErrors.title}</FieldError>
            </Field>
            <Field>
              <FieldLabel htmlFor="slug">Slug</FieldLabel>
              <Input
                id="slug"
                name="slug"
                type="text"
                value={formData.slug}
                onChange={handleSlugChange}
                disabled={isLoading}
              />
              <FieldError>{formErrors.slug}</FieldError>
            </Field>
            <Field>
              <FieldLabel htmlFor="authoredBy">Authored By</FieldLabel>
              <Input
                id="authoredBy"
                name="authoredBy"
                type="text"
                value={formData.authoredBy}
                onChange={handleChange}
                disabled={isLoading}
              />
              <FieldError>{formErrors.excerpt}</FieldError>
            </Field>
            <Field>
              <FieldLabel htmlFor="excerpt">Excerpt</FieldLabel>
              <Textarea
                id="excerpt"
                name="excerpt"
                rows={2}
                value={formData.excerpt}
                onChange={handleChange}
                disabled={isLoading}
              />
              <FieldError>{formErrors.excerpt}</FieldError>
            </Field>
            <Field>
              <FieldLabel>Body</FieldLabel>
              <MarkdownEditor
                variant="events"
                markdown={formData.body}
                onChange={handleBodyChange}
                disabled={isLoading}
              />
              <FieldError>{formErrors.body}</FieldError>
            </Field>
            <Field>
              <FieldLabel htmlFor="tags">Tags</FieldLabel>
              <FieldDescription>Press Enter or comma to add a tag</FieldDescription>
              <TagInput
                id="tags"
                tags={formData.tags}
                suggestions={tagSuggestions}
                onChange={handleTagsChange}
                disabled={isLoading}
              />
            </Field>
          </FieldGroup>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Links</CardTitle>
        </CardHeader>
        <CardContent>
          <FieldGroup>
            <Field>
              <FieldDescription>External pages related to this post</FieldDescription>
              <LinkInput
                id="links"
                links={formData.links}
                errors={linkErrors}
                onChange={handleLinksChange}
                disabled={isLoading}
              />
            </Field>
          </FieldGroup>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Featured Image</CardTitle>
        </CardHeader>
        <CardContent>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="featuredImageAssetId">Image</FieldLabel>
              <FieldDescription>Upload images on the Assets page first</FieldDescription>
              <Select
                value={formData.featuredImageAssetId}
                onValueChange={handleFeaturedImageChange}
                disabled={isLoading}>
                <SelectTrigger id="featuredImageAssetId" className="w-full">
                  <SelectValue placeholder="Select an image" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NO_FEATURED_IMAGE_VALUE}>No image</SelectItem>
                  {imageAssets.map((asset) => (
                    <SelectItem key={asset.id} value={String(asset.id)}>
                      {asset.fileName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FieldError>{formErrors.featuredImageAssetId}</FieldError>
            </Field>
            <Field>
              <FieldLabel htmlFor="featuredImageHighResAssetId">High resolution image</FieldLabel>
              <FieldDescription>Optional larger version of the image above</FieldDescription>
              <Select
                value={formData.featuredImageHighResAssetId}
                onValueChange={handleFeaturedImageHighResChange}
                disabled={isLoading || !hasFeaturedImage(formData)}>
                <SelectTrigger id="featuredImageHighResAssetId" className="w-full">
                  <SelectValue placeholder="Select an image" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NO_FEATURED_IMAGE_VALUE}>No high resolution image</SelectItem>
                  {imageAssets.map((asset) => (
                    <SelectItem key={asset.id} value={String(asset.id)}>
                      {asset.fileName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FieldError>{formErrors.featuredImageHighResAssetId}</FieldError>
            </Field>
            <Field>
              <FieldLabel htmlFor="featuredImageAltText">Alt text</FieldLabel>
              <FieldDescription>Describes the image for screen readers and the RSS feed</FieldDescription>
              <Input
                id="featuredImageAltText"
                name="featuredImageAltText"
                type="text"
                value={formData.featuredImageAltText}
                onChange={handleChange}
                disabled={isLoading}
              />
              <FieldError>{formErrors.featuredImageAltText}</FieldError>
            </Field>
          </FieldGroup>
        </CardContent>
      </Card>

      <FormActions>
        <Button type="submit" disabled={isLoading}>
          {isLoading ? (
            <>
              <Spinner /> {submitLoadingLabel}
            </>
          ) : (
            submitLabel
          )}
        </Button>
      </FormActions>
    </form>
  )
}
