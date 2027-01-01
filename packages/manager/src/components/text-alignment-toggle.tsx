import { activeEditor$, editorInTable$, SingleChoiceToggleGroup, useCellValues } from '@mdxeditor/editor'
import { $getSelection, $isElementNode, $isRangeSelection } from 'lexical'
import { TextAlignCenter, TextAlignEnd, TextAlignStart } from 'lucide-react'
import { useCallback, useSyncExternalStore } from 'react'
import { isTextAlignmentDirectiveName, TEXT_ALIGNMENT_LABELS, type TextAlignment } from '@/lib/text-alignment'

const ALIGNMENT_ICONS = {
  left: TextAlignStart,
  center: TextAlignCenter,
  right: TextAlignEnd,
}

const TOGGLE_ITEMS = (Object.keys(TEXT_ALIGNMENT_LABELS) as Array<TextAlignment>).map((alignment) => {
  const Icon = ALIGNMENT_ICONS[alignment]
  return { value: alignment, title: TEXT_ALIGNMENT_LABELS[alignment], contents: <Icon className="size-5" /> }
})

function $getSelectedBlocks() {
  const selection = $getSelection()
  if (!$isRangeSelection(selection)) return []

  const blocks = selection.getNodes().map((node) => node.getTopLevelElement())
  return [...new Set(blocks)].filter($isElementNode)
}

function $getSelectionAlignment(): TextAlignment {
  const format = $getSelectedBlocks()[0]?.getFormatType()
  return isTextAlignmentDirectiveName(format) ? format : 'left'
}

export function TextAlignmentToggle() {
  const [activeEditor, isInTable] = useCellValues(activeEditor$, editorInTable$)

  // Listens to the editor itself, as changing the alignment leaves the selection where it was.
  const subscribeToEditorUpdates = useCallback(
    (onUpdate: () => void) => activeEditor?.registerUpdateListener(onUpdate) ?? (() => {}),
    [activeEditor],
  )
  const currentAlignment = useSyncExternalStore(
    subscribeToEditorUpdates,
    () => activeEditor?.getEditorState().read($getSelectionAlignment) ?? 'left',
  )

  // Choosing the pressed item reports an empty value, which clears the alignment.
  const applyAlignment = (alignment: TextAlignment | '') => {
    const format = isTextAlignmentDirectiveName(alignment) ? alignment : ''
    activeEditor?.update(() => $getSelectedBlocks().forEach((block) => block.setFormat(format)))
  }

  return (
    <SingleChoiceToggleGroup
      value={currentAlignment}
      items={TOGGLE_ITEMS}
      onChange={applyAlignment}
      disabled={isInTable}
    />
  )
}
