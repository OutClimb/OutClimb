const BUTTON_DIRECTIVE_NAME = 'button'
const SECONDARY_VARIANT = 'secondary'
const PRIMARY_VARIANT = 'primary'
const DIRECTIVE_TYPES = ['textDirective', 'leafDirective', 'containerDirective']

type MarkdownNode = {
  type: string
  name?: string
  value?: string
  attributes?: Record<string, string | null | undefined> | null
  children?: Array<MarkdownNode>
  data?: { hName: string; hProperties: Record<string, string> }
  position?: { start: { offset?: number }; end: { offset?: number } }
}

// Turns the editor's `:button[label]{href variant}` directive into a link.
// Anything else that merely looks like a directive is left as it was written.
export function remarkButtonLinks() {
  return (tree: MarkdownNode, file: { value: unknown }) => transformChildren(tree, String(file.value))
}

function transformChildren(node: MarkdownNode, source: string) {
  node.children = node.children?.map((child) => {
    if (isButtonLink(child)) return buildButtonLink(child)
    if (DIRECTIVE_TYPES.includes(child.type)) return restoreSource(child, source)

    transformChildren(child, source)
    return child
  })
}

function isButtonLink(node: MarkdownNode): boolean {
  return node.type === 'textDirective' && node.name === BUTTON_DIRECTIVE_NAME
}

function buildButtonLink(node: MarkdownNode): MarkdownNode {
  const variant = node.attributes?.variant === SECONDARY_VARIANT ? SECONDARY_VARIANT : PRIMARY_VARIANT

  return {
    ...node,
    data: { hName: 'a', hProperties: { href: node.attributes?.href ?? '', dataButtonVariant: variant } },
  }
}

function restoreSource(node: MarkdownNode, source: string): MarkdownNode {
  const text = { type: 'text', value: source.slice(node.position?.start.offset, node.position?.end.offset) }

  return node.type === 'textDirective' ? text : { type: 'paragraph', children: [text] }
}
