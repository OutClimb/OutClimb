import { BlockEditor } from '@/components/page/block-editor'
import { OptionSelect } from '@/components/page/option-select'
import { Button } from '@/components/ui/button'
import { Card, CardAction, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import {
  allowsHeroAndHeaderBlock,
  getBlockErrorKey,
  getSectionTitle,
  getVisibleColumns,
  hasHeaderBlock,
  hasHiddenBlocks,
  PAGE_BOTTOM_DIVIDER_LABELS,
  PAGE_LAYOUT_LABELS,
  PAGE_THEME_LABELS,
  type BlockDraft,
  type SectionDraft,
} from '@/lib/page'
import type { Asset } from '@/types/asset'
import type { Form } from '@/types/form'
import type { PageLayout } from '@/types/page'
import { cn } from 'cn'
import { ChevronDownIcon, ChevronRightIcon, ChevronUpIcon, Trash2 } from 'lucide-react'
import { useState } from 'react'

const COLUMN_GRID_CLASS_NAMES: Record<PageLayout, string> = {
  one_column: '',
  two_column_even: 'lg:grid-cols-2',
  two_column_even_with_header: 'lg:grid-cols-2',
  two_column_narrow_left: 'lg:grid-cols-2',
  two_column_narrow_left_with_header: 'lg:grid-cols-2',
  two_column_narrow_right: 'lg:grid-cols-2',
  two_column_narrow_right_with_header: 'lg:grid-cols-2',
  three_column: 'lg:grid-cols-3',
  three_column_with_header: 'lg:grid-cols-3',
  four_column: 'lg:grid-cols-4',
  four_column_with_header: 'lg:grid-cols-4',
}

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
  const [isCollapsed, setIsCollapsed] = useState(false)

  const title = getSectionTitle(section, position)
  const visibleBlocks = getVisibleColumns(section)
  const headerBlockCount = hasHeaderBlock(section.layout) ? 1 : 0
  const headerBlock = headerBlockCount > 0 ? visibleBlocks[0] : undefined
  const columns = visibleBlocks.slice(headerBlockCount)
  const contentId = `${section.key}-content`
  const hasErrors = visibleBlocks.some((_, blockIndex) => blockErrors[getBlockErrorKey(section.key, blockIndex)])

  return (
    <Card>
      <CardHeader className="items-center">
        <CardTitle>
          <button
            type="button"
            className="flex items-center gap-2 text-left"
            aria-expanded={!isCollapsed}
            aria-controls={contentId}
            onClick={() => setIsCollapsed((previous) => !previous)}>
            <ChevronRightIcon className={cn('size-4 shrink-0 transition-transform', !isCollapsed && 'rotate-90')} />
            {title}
          </button>
        </CardTitle>
        {isCollapsed && hasErrors && <FieldError>This section has errors</FieldError>}
        <CardAction className="row-span-1 self-center">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`Move ${title} up`}
            onClick={() => onMove(-1)}
            disabled={disabled || position === 0}>
            <ChevronUpIcon />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`Move ${title} down`}
            onClick={() => onMove(1)}
            disabled={disabled || position === sectionCount - 1}>
            <ChevronDownIcon />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`Remove ${title}`}
            onClick={onRemove}
            disabled={disabled}>
            <Trash2 />
          </Button>
        </CardAction>
      </CardHeader>
      {!isCollapsed && (
        <CardContent id={contentId}>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor={`${section.key}-name`}>Name</FieldLabel>
              <FieldDescription>Only shown here, to help keep track of sections</FieldDescription>
              <Input
                id={`${section.key}-name`}
                value={section.name}
                onChange={(event) => onChange({ name: event.target.value })}
                disabled={disabled}
              />
            </Field>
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

            {headerBlock && (
              <BlockEditor
                id={`${section.key}-header`}
                label="Header content"
                block={headerBlock}
                error={blockErrors[getBlockErrorKey(section.key, 0)]}
                assets={assets}
                forms={forms}
                onChange={(changes) => onBlockChange(0, changes)}
                disabled={disabled}
              />
            )}

            <div className={cn('grid items-start gap-5', COLUMN_GRID_CLASS_NAMES[section.layout])}>
              {columns.map((block, columnIndex) => {
                const blockIndex = columnIndex + headerBlockCount
                return (
                  <BlockEditor
                    key={blockIndex}
                    id={`${section.key}-column-${columnIndex}`}
                    label={columns.length === 1 ? 'Content' : `Column ${columnIndex + 1} content`}
                    block={block}
                    allowsHeroAndHeader={allowsHeroAndHeaderBlock(section.layout)}
                    error={blockErrors[getBlockErrorKey(section.key, blockIndex)]}
                    assets={assets}
                    forms={forms}
                    onChange={(changes) => onBlockChange(blockIndex, changes)}
                    disabled={disabled}
                  />
                )
              })}
            </div>
          </FieldGroup>
        </CardContent>
      )}
    </Card>
  )
}
