import {
  ButtonWithTooltip,
  insertDirective$,
  readOnly$,
  useCellValue,
  usePublisher,
  type DirectiveEditorProps,
} from '@mdxeditor/editor'
import { MousePointerClick } from 'lucide-react'
import { useCallback, useState, type FormEvent } from 'react'
import { OptionSelect } from '@/components/page/option-select'
import { Button } from '@/components/ui/button'
import { buttonVariants } from '@/components/ui/buttonVariants'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import {
  BUTTON_LINK_VARIANT_LABELS,
  createButtonLinkDirective,
  DEFAULT_BUTTON_LINK_VARIANT,
  isButtonLinkComplete,
  readButtonLink,
  type ButtonLink,
  type ButtonLinkVariant,
  type TextDirective,
} from '@/lib/button-link'

const EMPTY_BUTTON_LINK: ButtonLink = { label: '', href: '', variant: DEFAULT_BUTTON_LINK_VARIANT }

const PREVIEW_VARIANT_MAP: Record<ButtonLinkVariant, 'default' | 'secondary'> = {
  primary: 'default',
  secondary: 'secondary',
}

interface ButtonLinkFormProps {
  initialButtonLink: ButtonLink
  submitLabel: string
  onSave: (buttonLink: ButtonLink) => void
  onRemove?: () => void
}

function ButtonLinkForm({ initialButtonLink, submitLabel, onSave, onRemove }: ButtonLinkFormProps) {
  const [buttonLink, setButtonLink] = useState(initialButtonLink)

  const updateButtonLink = (changes: Partial<ButtonLink>) => setButtonLink((current) => ({ ...current, ...changes }))

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    event.stopPropagation()
    onSave({ ...buttonLink, label: buttonLink.label.trim(), href: buttonLink.href.trim() })
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-5">
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="button-link-label">Label</FieldLabel>
          <Input
            id="button-link-label"
            value={buttonLink.label}
            onChange={(event) => updateButtonLink({ label: event.target.value })}
            autoFocus
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="button-link-href">URL</FieldLabel>
          <Input
            id="button-link-href"
            value={buttonLink.href}
            onChange={(event) => updateButtonLink({ href: event.target.value })}
            placeholder="https://"
          />
        </Field>
        <OptionSelect
          id="button-link-variant"
          label="Style"
          value={buttonLink.variant}
          options={BUTTON_LINK_VARIANT_LABELS}
          onChange={(variant) => updateButtonLink({ variant })}
        />
      </FieldGroup>
      <DialogFooter>
        {onRemove && (
          <Button type="button" variant="destructive" onClick={onRemove}>
            Remove
          </Button>
        )}
        <Button type="submit" disabled={!isButtonLinkComplete(buttonLink)}>
          {submitLabel}
        </Button>
      </DialogFooter>
    </form>
  )
}

interface ButtonLinkDialogProps extends ButtonLinkFormProps {
  open: boolean
  onOpenChange: (isOpen: boolean) => void
  title: string
}

function ButtonLinkDialog({ open, onOpenChange, title, ...formProps }: ButtonLinkDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <ButtonLinkForm {...formProps} />
      </DialogContent>
    </Dialog>
  )
}

export function ButtonLinkEditor({ mdastNode, lexicalNode, parentEditor }: DirectiveEditorProps<TextDirective>) {
  const isReadOnly = useCellValue(readOnly$)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const buttonLink = readButtonLink(mdastNode)

  const handleSave = useCallback(
    (updatedButtonLink: ButtonLink) => {
      parentEditor.update(() => lexicalNode.setMdastNode(createButtonLinkDirective(updatedButtonLink)))
      setIsDialogOpen(false)
    },
    [parentEditor, lexicalNode],
  )

  const handleRemove = useCallback(() => {
    parentEditor.update(() => lexicalNode.remove())
    setIsDialogOpen(false)
  }, [parentEditor, lexicalNode])

  return (
    <>
      <button
        type="button"
        className={buttonVariants({ variant: PREVIEW_VARIANT_MAP[buttonLink.variant] })}
        title={buttonLink.href}
        disabled={isReadOnly}
        onClick={() => setIsDialogOpen(true)}>
        {buttonLink.label}
      </button>
      <ButtonLinkDialog
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        title="Edit button link"
        submitLabel="Save"
        initialButtonLink={buttonLink}
        onSave={handleSave}
        onRemove={handleRemove}
      />
    </>
  )
}

export function InsertButtonLink() {
  const insertDirective = usePublisher(insertDirective$)
  const [isDialogOpen, setIsDialogOpen] = useState(false)

  const handleSave = useCallback(
    (buttonLink: ButtonLink) => {
      insertDirective(createButtonLinkDirective(buttonLink))
      setIsDialogOpen(false)
    },
    [insertDirective],
  )

  return (
    <>
      <ButtonWithTooltip title="Insert button link" onClick={() => setIsDialogOpen(true)}>
        <MousePointerClick className="size-5" />
      </ButtonWithTooltip>
      <ButtonLinkDialog
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        title="Insert button link"
        submitLabel="Insert"
        initialButtonLink={EMPTY_BUTTON_LINK}
        onSave={handleSave}
      />
    </>
  )
}
