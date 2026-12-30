import type { DirectiveEditorProps } from '@mdxeditor/editor'

type Directive = DirectiveEditorProps['mdastNode']
export type TextDirective = Extract<Directive, { type: 'textDirective' }>

export const BUTTON_LINK_DIRECTIVE_NAME = 'button'

export const BUTTON_LINK_VARIANT_LABELS = {
  primary: 'Primary',
  secondary: 'Secondary',
} as const

export type ButtonLinkVariant = keyof typeof BUTTON_LINK_VARIANT_LABELS

export const DEFAULT_BUTTON_LINK_VARIANT: ButtonLinkVariant = 'primary'

export interface ButtonLink {
  label: string
  href: string
  variant: ButtonLinkVariant
}

export function isButtonLinkDirective(directive: Directive): directive is TextDirective {
  return directive.type === 'textDirective' && directive.name === BUTTON_LINK_DIRECTIVE_NAME
}

function isButtonLinkVariant(value: unknown): value is ButtonLinkVariant {
  return typeof value === 'string' && Object.hasOwn(BUTTON_LINK_VARIANT_LABELS, value)
}

type PhrasingNode = TextDirective['children'][number]

function collectText(node: PhrasingNode): string {
  if ('value' in node) return node.value
  if ('children' in node) return node.children.map(collectText).join('')
  return ''
}

function readDirectiveLabel(directive: TextDirective): string {
  return directive.children.map(collectText).join('')
}

export function readButtonLink(directive: TextDirective): ButtonLink {
  const variant = directive.attributes?.variant
  return {
    label: readDirectiveLabel(directive),
    href: directive.attributes?.href ?? '',
    variant: isButtonLinkVariant(variant) ? variant : DEFAULT_BUTTON_LINK_VARIANT,
  }
}

export function createButtonLinkDirective({ label, href, variant }: ButtonLink): TextDirective {
  return {
    type: 'textDirective',
    name: BUTTON_LINK_DIRECTIVE_NAME,
    attributes: { href, variant },
    children: [{ type: 'text', value: label }],
  }
}

export function isButtonLinkComplete({ label, href }: ButtonLink): boolean {
  return label.trim() !== '' && href.trim() !== ''
}
