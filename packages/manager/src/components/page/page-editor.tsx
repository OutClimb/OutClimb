import { fetchAssets } from '@/api/asset'
import { fetchForms } from '@/api/form'
import { fetchPages } from '@/api/page'
import { AssetPicker } from '@/components/asset/asset-picker'
import { FormActions } from '@/components/form-actions'
import { OptionSelect } from '@/components/page/option-select'
import { SectionEditor } from '@/components/page/section-editor'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Spinner } from '@/components/ui/spinner'
import { Textarea } from '@/components/ui/textarea'
import { UnauthorizedError } from '@/errors/unauthorized'
import {
  buildPageRequest,
  createEmptyPageDraft,
  createEmptySection,
  draftFromPage,
  formatPublishDateInput,
  hasPageErrors,
  HOMEPAGE_SLUG,
  moveSection,
  NO_PAGE_ERRORS,
  validatePageDraft,
  type BlockDraft,
  type PageDraft,
  type PublishMode,
  type SectionDraft,
} from '@/lib/page'
import { slugify } from '@/lib/slug'
import useAssetStore from '@/stores/asset'
import useSelfStore, { READ_PERMISSION } from '@/stores/self'
import type { Form } from '@/types/form'
import type { Page, PageRequest, PageSummary } from '@/types/page'
import { useNavigate } from '@tanstack/react-router'
import { PlusIcon } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'

const SAVE_FAILED_MESSAGE = 'An error occurred while saving the page. Please try again.'
const LOAD_OPTIONS_FAILED_MESSAGE = 'Unable to load images and forms. Reload the page to try again.'
const INVALID_PAGE_MESSAGE = 'Please fix the highlighted fields.'
const IMAGE_FILE_EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp']
const PUBLISH_MODE_OPTIONS: Record<PublishMode, string> = { draft: 'Draft', publish: 'Publish on date' }

interface PageEditorProps {
  initialPage?: Page
  onSave: (request: PageRequest) => Promise<void>
  submitLabel: string
  submitLoadingLabel: string
}

export function PageEditor({ initialPage, onSave, submitLabel, submitLoadingLabel }: PageEditorProps) {
  const navigate = useNavigate()
  const { hasPermission, token } = useSelfStore()
  const { data: assetsById, populate: populateAssets } = useAssetStore()

  const [draft, setDraft] = useState<PageDraft>(() =>
    initialPage ? draftFromPage(initialPage) : createEmptyPageDraft(),
  )
  const [errors, setErrors] = useState(NO_PAGE_ERRORS)
  const [saveError, setSaveError] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [isSlugManuallyEdited, setIsSlugManuallyEdited] = useState(Boolean(initialPage))
  const [forms, setForms] = useState<Array<Form>>([])
  const [existingPages, setExistingPages] = useState<Array<PageSummary>>([])

  const assets = useMemo(() => Object.values(assetsById), [assetsById])
  const isHomepage = initialPage?.slug === HOMEPAGE_SLUG
  const canReadForms = hasPermission('form', READ_PERMISSION)

  useEffect(() => {
    const loadOptions = async () => {
      try {
        const [fetchedAssets, fetchedPages, fetchedForms] = await Promise.all([
          fetchAssets(token ?? ''),
          fetchPages(token ?? ''),
          canReadForms ? fetchForms(token ?? '') : [],
        ])
        populateAssets(fetchedAssets)
        setExistingPages(fetchedPages)
        setForms(fetchedForms)
      } catch (error) {
        if (error instanceof UnauthorizedError) {
          navigate({ to: '/manage/login' })
        } else {
          setSaveError(LOAD_OPTIONS_FAILED_MESSAGE)
        }
      }
    }
    loadOptions()
  }, [token, canReadForms, populateAssets, navigate])

  const updateDraft = (changes: Partial<PageDraft>) => {
    setDraft((previous) => ({ ...previous, ...changes }))
  }

  const updateSections = (update: (sections: Array<SectionDraft>) => Array<SectionDraft>) => {
    setDraft((previous) => ({ ...previous, sections: update(previous.sections) }))
  }

  const updateSection = (key: string, update: (section: SectionDraft) => SectionDraft) => {
    updateSections((sections) => sections.map((section) => (section.key === key ? update(section) : section)))
  }

  const updateBlock = (key: string, columnIndex: number, changes: Partial<BlockDraft>) => {
    updateSection(key, (section) => ({
      ...section,
      columns: section.columns.map((block, index) => (index === columnIndex ? { ...block, ...changes } : block)),
    }))
  }

  const handleNameChange = (name: string) => {
    updateDraft(isSlugManuallyEdited ? { name } : { name, slug: slugify(name) })
  }

  const handleSlugChange = (slug: string) => {
    setIsSlugManuallyEdited(true)
    updateDraft({ slug })
  }

  const handlePublishModeChange = (publishMode: PublishMode) => {
    const needsDate = publishMode === 'publish' && !draft.publishedAt
    updateDraft(needsDate ? { publishMode, publishedAt: formatPublishDateInput(Date.now()) } : { publishMode })
  }

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const otherPages = existingPages.filter((page) => page.id !== initialPage?.id)
    const nextErrors = validatePageDraft(draft, { isHomepage, otherPages, now: new Date() })
    setErrors(nextErrors)
    if (hasPageErrors(nextErrors)) {
      setSaveError(INVALID_PAGE_MESSAGE)
      return
    }

    setIsSaving(true)
    setSaveError('')
    try {
      await onSave(buildPageRequest(draft))
    } catch {
      setSaveError(SAVE_FAILED_MESSAGE)
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Details</CardTitle>
        </CardHeader>
        <CardContent>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="name">Name</FieldLabel>
              <Input
                id="name"
                value={draft.name}
                onChange={(event) => handleNameChange(event.target.value)}
                disabled={isSaving}
              />
              <FieldError>{errors.name}</FieldError>
            </Field>
            <Field>
              <FieldLabel htmlFor="slug">Slug</FieldLabel>
              <FieldDescription>
                {isHomepage
                  ? 'This is the homepage, so its address cannot be changed'
                  : 'The address of the page, such as about or about/team'}
              </FieldDescription>
              <Input
                id="slug"
                value={draft.slug}
                onChange={(event) => handleSlugChange(event.target.value)}
                disabled={isSaving || isHomepage}
              />
              <FieldError>{errors.slug}</FieldError>
            </Field>
            <div className="grid gap-5 sm:grid-cols-2">
              <OptionSelect
                id="publishMode"
                label="Status"
                value={draft.publishMode}
                options={PUBLISH_MODE_OPTIONS}
                onChange={handlePublishModeChange}
                disabled={isSaving || isHomepage}
              />
              {draft.publishMode === 'publish' && (
                <Field>
                  <FieldLabel htmlFor="publishedAt">Publish date (Central Time)</FieldLabel>
                  <Input
                    id="publishedAt"
                    type="datetime-local"
                    value={draft.publishedAt}
                    onChange={(event) => updateDraft({ publishedAt: event.target.value })}
                    disabled={isSaving || isHomepage}
                  />
                  <FieldError>{errors.publishedAt}</FieldError>
                </Field>
              )}
            </div>
          </FieldGroup>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Social Sharing</CardTitle>
        </CardHeader>
        <CardContent>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="ogTitle">Title</FieldLabel>
              <Input
                id="ogTitle"
                value={draft.ogTitle}
                onChange={(event) => updateDraft({ ogTitle: event.target.value })}
                disabled={isSaving}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="ogDescription">Description</FieldLabel>
              <Textarea
                id="ogDescription"
                rows={2}
                value={draft.ogDescription}
                onChange={(event) => updateDraft({ ogDescription: event.target.value })}
                disabled={isSaving}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="ogImage">Image</FieldLabel>
              <AssetPicker
                id="ogImage"
                assets={assets}
                extensions={IMAGE_FILE_EXTENSIONS}
                selectedAssetId={draft.ogImageAssetId}
                onSelect={(ogImageAssetId) => updateDraft({ ogImageAssetId })}
                title="Select an image"
                placeholder="Select an image"
                clearLabel="No image"
                disabled={isSaving}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="ogImageAltText">Image alt text</FieldLabel>
              <Input
                id="ogImageAltText"
                value={draft.ogImageAltText}
                onChange={(event) => updateDraft({ ogImageAltText: event.target.value })}
                disabled={isSaving}
              />
              <FieldError>{errors.ogImageAltText}</FieldError>
            </Field>
          </FieldGroup>
        </CardContent>
      </Card>

      {draft.sections.map((section, position) => (
        <SectionEditor
          key={section.key}
          section={section}
          position={position}
          sectionCount={draft.sections.length}
          blockErrors={errors.blocks}
          assets={assets}
          forms={forms}
          onChange={(changes) => updateSection(section.key, (previous) => ({ ...previous, ...changes }))}
          onBlockChange={(columnIndex, changes) => updateBlock(section.key, columnIndex, changes)}
          onMove={(offset) => updateSections((sections) => moveSection(sections, position, position + offset))}
          onRemove={() => updateSections((sections) => sections.filter((other) => other.key !== section.key))}
          disabled={isSaving}
        />
      ))}

      <div>
        <Button
          type="button"
          variant="outline"
          onClick={() => updateSections((sections) => [...sections, createEmptySection()])}
          disabled={isSaving}>
          <PlusIcon /> Add section
        </Button>
      </div>

      {saveError && (
        <Alert variant="destructive">
          <AlertDescription>{saveError}</AlertDescription>
        </Alert>
      )}

      <FormActions>
        <Button type="submit" disabled={isSaving}>
          {isSaving ? (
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
