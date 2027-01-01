const ALIGNMENT_DIRECTIVE_NAMES = ['center', 'right']

type MarkdownNode = {
  type: string
  name?: string
  children?: Array<MarkdownNode>
  data?: { hProperties?: Record<string, string> }
}

// Replaces the editor's `:::center` and `:::right` containers with the blocks inside them, each marked with its
// alignment. Dropping the container keeps those blocks siblings of the rest, so spacing between them is unchanged.
export function remarkTextAlignment() {
  return (tree: MarkdownNode) => alignChildren(tree)
}

function alignChildren(node: MarkdownNode) {
  node.children = node.children?.flatMap((child) => {
    alignChildren(child)
    return isAlignmentDirective(child) ? listAlignedBlocks(child) : [child]
  })
}

function isAlignmentDirective(node: MarkdownNode): boolean {
  return node.type === 'containerDirective' && ALIGNMENT_DIRECTIVE_NAMES.includes(node.name ?? '')
}

function listAlignedBlocks(directive: MarkdownNode): Array<MarkdownNode> {
  return (directive.children ?? []).map((block) => ({
    ...block,
    data: { ...block.data, hProperties: { ...block.data?.hProperties, dataTextAlign: directive.name ?? '' } },
  }))
}
