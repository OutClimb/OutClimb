import { AssetPicker } from '@/components/asset/asset-picker'
import { MarkdownEditor } from '@/components/markdown-editor'
import { OptionSelect } from '@/components/page/option-select'
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import {
  MAX_BLOCK_ITEM_COUNT,
  MIN_BLOCK_ITEM_COUNT,
  NO_BLOCK_TYPE,
  PAGE_BLOCK_TYPE_LABELS,
  type BlockDraft,
} from '@/lib/page'
import type { Asset } from '@/types/asset'
import type { Form } from '@/types/form'

const IMAGE_FILE_EXTENSIONS = ['jpg', 'jpeg', 'png', 'svg', 'webp', 'gif']
const NO_FORM_VALUE = 'none'

const BLOCK_TYPE_OPTIONS: Record<BlockDraft['type'], string> = {
  [NO_BLOCK_TYPE]: 'Empty',
  ...PAGE_BLOCK_TYPE_LABELS,
}

interface BlockEditorProps {
  id: string
  label: string
  block: BlockDraft
  error?: string
  allowsHeroAndHeader?: boolean
  assets: Array<Asset>
  forms: Array<Form>
  onChange: (changes: Partial<BlockDraft>) => void
  disabled?: boolean
}

function ImagePickerFields({ id, block, assets, onChange, disabled }: BlockEditorProps) {
  return (
    <>
      <Field>
        <FieldLabel htmlFor={`${id}-image`}>Image</FieldLabel>
        <AssetPicker
          id={`${id}-image`}
          assets={assets}
          extensions={IMAGE_FILE_EXTENSIONS}
          selectedAssetId={block.assetId}
          onSelect={(assetId) => onChange({ assetId })}
          title="Select an image"
          placeholder="Select an image"
          clearLabel="No image"
          disabled={disabled}
        />
      </Field>
      <Field>
        <FieldLabel htmlFor={`${id}-high-res-image`}>High resolution image</FieldLabel>
        <FieldDescription>Optional larger version of the image above</FieldDescription>
        <AssetPicker
          id={`${id}-high-res-image`}
          assets={assets}
          extensions={IMAGE_FILE_EXTENSIONS}
          selectedAssetId={block.highResAssetId}
          onSelect={(highResAssetId) => onChange({ highResAssetId })}
          title="Select a high resolution image"
          placeholder="Select an image"
          clearLabel="No high resolution image"
          disabled={disabled || block.assetId === null}
        />
      </Field>
    </>
  )
}

function ImageBlockFields(props: BlockEditorProps) {
  const { id, block, onChange, disabled } = props

  return (
    <>
      <ImagePickerFields {...props} />
      <Field>
        <FieldLabel htmlFor={`${id}-alt-text`}>Alt text</FieldLabel>
        <FieldDescription>Describes the image for screen readers</FieldDescription>
        <Input
          id={`${id}-alt-text`}
          value={block.altText}
          onChange={(event) => onChange({ altText: event.target.value })}
          disabled={disabled}
        />
      </Field>
    </>
  )
}

function FormBlockFields({ id, block, forms, onChange, disabled }: BlockEditorProps) {
  const formOptions: Record<string, string> = { [NO_FORM_VALUE]: 'Select a form' }
  if (block.formId !== null) {
    formOptions[String(block.formId)] = block.formSlug
  }
  for (const form of forms) {
    formOptions[String(form.id)] = form.name
  }

  return (
    <OptionSelect
      id={`${id}-form`}
      label="Form"
      value={block.formId === null ? NO_FORM_VALUE : String(block.formId)}
      options={formOptions}
      onChange={(value) => onChange({ formId: value === NO_FORM_VALUE ? null : Number(value) })}
      disabled={disabled}
    />
  )
}

function ItemCountBlockFields({ id, block, onChange, disabled }: BlockEditorProps) {
  return (
    <>
      <Field>
        <FieldLabel htmlFor={`${id}-title`}>Title</FieldLabel>
        <Input
          id={`${id}-title`}
          type="text"
          value={block.title}
          onChange={(event) => onChange({ title: event.target.value })}
          disabled={disabled}
        />
      </Field>
      <Field>
        <FieldLabel htmlFor={`${id}-subtitle`}>Subtitle</FieldLabel>
        <Input
          id={`${id}-subtitle`}
          type="text"
          value={block.subtitle}
          onChange={(event) => onChange({ subtitle: event.target.value })}
          disabled={disabled}
        />
      </Field>
      <Field>
        <FieldLabel htmlFor={`${id}-count`}>Number to show</FieldLabel>
        <Input
          id={`${id}-count`}
          type="number"
          min={MIN_BLOCK_ITEM_COUNT}
          max={MAX_BLOCK_ITEM_COUNT}
          value={block.itemCount}
          onChange={(event) => onChange({ itemCount: event.target.value })}
          disabled={disabled}
        />
      </Field>
    </>
  )
}

function HeaderBlockFields(props: BlockEditorProps) {
  const { id, block, onChange, disabled } = props

  return (
    <>
      <Field>
        <FieldLabel htmlFor={`${id}-title`}>Title</FieldLabel>
        <Input
          id={`${id}-title`}
          type="text"
          value={block.title}
          onChange={(event) => onChange({ title: event.target.value })}
          disabled={disabled}
        />
      </Field>
      <Field>
        <FieldLabel htmlFor={`${id}-subtitle`}>Subtitle</FieldLabel>
        <Input
          id={`${id}-subtitle`}
          type="text"
          value={block.subtitle}
          onChange={(event) => onChange({ subtitle: event.target.value })}
          disabled={disabled}
        />
      </Field>
      <Field>
        <FieldLabel>Body</FieldLabel>
        <MarkdownEditor
          variant="unstructured"
          markdown={block.body}
          onChange={(body) => onChange({ body })}
          disabled={disabled}
        />
      </Field>
      <ImageBlockFields {...props} />
    </>
  )
}

function HeroBlockFields(props: BlockEditorProps) {
  const { id, block, onChange, disabled } = props

  return (
    <>
      <Field>
        <FieldLabel htmlFor={`${id}-title`}>Title</FieldLabel>
        <Input
          id={`${id}-title`}
          type="text"
          value={block.title}
          onChange={(event) => onChange({ title: event.target.value })}
          disabled={disabled}
        />
      </Field>
      <ImagePickerFields {...props} />
    </>
  )
}

function BlockFields(props: BlockEditorProps) {
  const { block, onChange, disabled } = props

  switch (block.type) {
    case 'rich_text':
      return (
        <Field>
          <FieldLabel>Text</FieldLabel>
          <MarkdownEditor
            variant="unstructured"
            markdown={block.body}
            onChange={(body) => onChange({ body })}
            disabled={disabled}
          />
        </Field>
      )
    case 'image':
      return <ImageBlockFields {...props} />
    case 'form':
      return <FormBlockFields {...props} />
    case 'latest_posts':
    case 'upcoming_events':
      return <ItemCountBlockFields {...props} />
    case 'header':
      return <HeaderBlockFields {...props} />
    case 'hero':
      return <HeroBlockFields {...props} />
    default:
      return null
  }
}

function listBlockTypeOptions(block: BlockDraft, allowsHeroAndHeader: boolean): typeof BLOCK_TYPE_OPTIONS {
  if (allowsHeroAndHeader || block.type === 'hero' || block.type === 'header') return BLOCK_TYPE_OPTIONS

  const { hero: _hero, header: _header, ...options } = BLOCK_TYPE_OPTIONS
  return options as typeof BLOCK_TYPE_OPTIONS
}

export function BlockEditor(props: BlockEditorProps) {
  const { id, label, block, error, allowsHeroAndHeader = false, onChange, disabled } = props

  return (
    <div className="rounded-lg border p-4">
      <FieldGroup>
        <OptionSelect
          id={`${id}-type`}
          label={label}
          value={block.type}
          options={listBlockTypeOptions(block, allowsHeroAndHeader)}
          onChange={(type) => onChange({ type })}
          disabled={disabled}
        />
        <BlockFields {...props} />
        <FieldError>{error}</FieldError>
      </FieldGroup>
    </div>
  )
}
