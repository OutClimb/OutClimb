import type { DirectiveDescriptor } from '@mdxeditor/editor'
import { ButtonLinkEditor } from '@/components/button-link'
import { BUTTON_LINK_DIRECTIVE_NAME, isButtonLinkDirective, type TextDirective } from '@/lib/button-link'

export const buttonLinkDirectiveDescriptor: DirectiveDescriptor<TextDirective> = {
  name: BUTTON_LINK_DIRECTIVE_NAME,
  type: 'textDirective',
  testNode: isButtonLinkDirective,
  attributes: ['href', 'variant'],
  hasChildren: true,
  Editor: ButtonLinkEditor,
}
