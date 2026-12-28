import { BlockEditor } from '@/components/page/block-editor'
import { OptionSelect } from '@/components/page/option-select'
import { Button } from '@/components/ui/button'
import { Card, CardAction, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { FieldDescription, FieldGroup } from '@/components/ui/field'
import {
  getBlockErrorKey,
  getVisibleColumns,
  hasHiddenBlocks,
  PAGE_BOTTOM_DIVIDER_LABELS,
  PAGE_LAYOUT_LABELS,
  PAGE_THEME_LABELS,
  type BlockDraft,
  type SectionDraft,
} from '@/lib/page'
import type { Asset } from '@/types/asset'
import type { Form } from '@/types/form'
import { ChevronDownIcon, ChevronUpIcon, Trash2 } from 'lucide-react'

interface SectionEditorProps {
  section: SectionDraft
  position: number
  sectionCount: number
  blockErrors: Record<string, string>
  assets: Array<Asset>
  forms: Array<Form>
  onChange: (changes: Partial<SectionDraft>) => void
  onBlockChange: (columnIndex: number, changes: Partial<BlockDraft>) => void
  onMove: (offset: number) => void
  onRemove: () => void
  disabled?: boolean
}

export function SectionEditor({
  section,
  position,
  sectionCount,
  blockErrors,
  assets,
  forms,
  onChange,
  onBlockChange,
  onMove,
  onRemove,
  disabled,
}: SectionEditorProps) {
  const sectionNumber = position + 1
  const columns = getVisibleColumns(section)

  return (
    <Card>
      <CardHeader>
        <CardTitle>Section {sectionNumber}</CardTitle>
        <CardAction>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`Move section ${sectionNumber} up`}
            onClick={() => onMove(-1)}
            disabled={disabled || position === 0}>
            <ChevronUpIcon />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`Move section ${sectionNumber} down`}
            onClick={() => onMove(1)}
            disabled={disabled || position === sectionCount - 1}>
            <ChevronDownIcon />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`Remove section ${sectionNumber}`}
            onClick={onRemove}
            disabled={disabled}>
            <Trash2 />
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent>
        <FieldGroup>
          <div className="grid gap-5 sm:grid-cols-3">
            <OptionSelect
              id={`${section.key}-theme`}
              label="Theme"
              value={section.theme}
              options={PAGE_THEME_LABELS}
              onChange={(theme) => onChange({ theme })}
              disabled={disabled}
            />
            <OptionSelect
              id={`${section.key}-layout`}
              label="Layout"
              value={section.layout}
              options={PAGE_LAYOUT_LABELS}
              onChange={(layout) => onChange({ layout })}
              disabled={disabled}
            />
            <OptionSelect
              id={`${section.key}-divider`}
              label="Bottom divider"
              value={section.bottomDivider}
              options={PAGE_BOTTOM_DIVIDER_LABELS}
              onChange={(bottomDivider) => onChange({ bottomDivider })}
              disabled={disabled}
            />
          </div>

          {hasHiddenBlocks(section) && (
            <FieldDescription>Content in columns hidden by this layout is discarded when you save.</FieldDescription>
          )}

          {columns.map((block, columnIndex) => (
            <BlockEditor
              key={columnIndex}
              id={`${section.key}-column-${columnIndex}`}
              label={columns.length === 1 ? 'Content' : `Column ${columnIndex + 1} content`}
              block={block}
              error={blockErrors[getBlockErrorKey(section.key, columnIndex)]}
              assets={assets}
              forms={forms}
              onChange={(changes) => onBlockChange(columnIndex, changes)}
              disabled={disabled}
            />
          ))}
        </FieldGroup>
      </CardContent>
    </Card>
  )
}
