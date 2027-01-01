export const TEXT_ALIGNMENT_LABELS = {
  left: 'Align left',
  center: 'Align center',
  right: 'Align right',
} as const

export type TextAlignment = keyof typeof TEXT_ALIGNMENT_LABELS

// Left is how text already renders, so only the others are written to markdown.
export type TextAlignmentDirectiveName = Exclude<TextAlignment, 'left'>

export function isTextAlignmentDirectiveName(value: unknown): value is TextAlignmentDirectiveName {
  return value === 'center' || value === 'right'
}
