import {
  addExportVisitor$,
  addImportVisitor$,
  createActiveEditorSubscription$,
  realmPlugin,
  type LexicalExportVisitor,
  type MdastImportVisitor,
} from '@mdxeditor/editor'
import {
  $isElementNode,
  $isRootNode,
  ParagraphNode,
  type ElementNode,
  type LexicalEditor,
  type LexicalNode,
} from 'lexical'
import type { ContainerDirective } from 'mdast-util-directive'
import { isTextAlignmentDirectiveName, type TextAlignmentDirectiveName } from '@/lib/text-alignment'

const OVERRIDE_DEFAULT_VISITOR_PRIORITY = 10
const TABLE_CELL_EDITOR_NAMESPACE = 'TableCellEditor'

function createAlignmentDirective(name: TextAlignmentDirectiveName, block: ContainerDirective['children'][number]) {
  return { type: 'containerDirective' as const, name, children: [block] }
}

function isAlignedBlock(node: LexicalNode): node is ElementNode {
  return (
    $isElementNode(node) &&
    isTextAlignmentDirectiveName(node.getFormatType()) &&
    !node.isEmpty() &&
    $isRootNode(node.getParent())
  )
}

// Table cells only hold inline markdown, so alignment pasted into one is removed before it can be saved.
function preventTableCellAlignment(editor: LexicalEditor) {
  if (editor._config.namespace !== TABLE_CELL_EDITOR_NAMESPACE) return () => {}

  return editor.registerNodeTransform(ParagraphNode, (paragraph) => {
    if (paragraph.getFormatType() !== '') paragraph.setFormat('')
  })
}

export const alignedBlockExportVisitor: LexicalExportVisitor<ElementNode, ContainerDirective> = {
  priority: OVERRIDE_DEFAULT_VISITOR_PRIORITY,
  testLexicalNode: isAlignedBlock,
  visitLexicalNode: ({ lexicalNode, mdastParent, actions }) => {
    actions.nextVisitor()

    const block = mdastParent.children.pop() as ContainerDirective['children'][number]
    const alignment = lexicalNode.getFormatType() as TextAlignmentDirectiveName
    actions.appendToParent(mdastParent, createAlignmentDirective(alignment, block))
  },
  shouldJoin: (previousNode, nextNode) =>
    previousNode.type === 'containerDirective' &&
    isTextAlignmentDirectiveName(nextNode.name) &&
    previousNode.name === nextNode.name,
  join: <Node>(previousNode: Node, nextNode: Node) => {
    const previousDirective = previousNode as ContainerDirective
    const nextDirective = nextNode as ContainerDirective
    return { ...previousDirective, children: [...previousDirective.children, ...nextDirective.children] } as Node
  },
}

export const alignmentDirectiveImportVisitor: MdastImportVisitor<ContainerDirective> = {
  priority: OVERRIDE_DEFAULT_VISITOR_PRIORITY,
  testNode: (node) => node.type === 'containerDirective' && isTextAlignmentDirectiveName(node.name),
  visitNode: ({ mdastNode, lexicalParent, actions }) => {
    const parent = lexicalParent as ElementNode
    const firstAlignedIndex = parent.getChildrenSize()

    actions.visitChildren(mdastNode, parent)

    const alignment = mdastNode.name as TextAlignmentDirectiveName
    parent
      .getChildren()
      .slice(firstAlignedIndex)
      .filter($isElementNode)
      .forEach((block) => block.setFormat(alignment))
  },
}

export const textAlignmentPlugin = realmPlugin({
  init: (realm) => {
    realm.pubIn({
      [addImportVisitor$]: alignmentDirectiveImportVisitor,
      [addExportVisitor$]: alignedBlockExportVisitor,
      [createActiveEditorSubscription$]: preventTableCellAlignment,
    })
  },
})
