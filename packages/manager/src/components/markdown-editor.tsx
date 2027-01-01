import '@mdxeditor/editor/style.css'
import {
  BlockTypeSelect,
  BoldItalicUnderlineToggles,
  CreateLink,
  directivesPlugin,
  headingsPlugin,
  imagePlugin,
  InsertTable,
  linkDialogPlugin,
  linkPlugin,
  listsPlugin,
  ListsToggle,
  markdownShortcutPlugin,
  MDXEditor,
  quotePlugin,
  Separator,
  tablePlugin,
  thematicBreakPlugin,
  toolbarPlugin,
  UndoRedo,
} from '@mdxeditor/editor'
import type { MDXEditorMethods } from '@mdxeditor/editor'
import { cn } from 'cn'
import { InsertButtonLink } from '@/components/button-link'
import { buttonLinkDirectiveDescriptor } from '@/components/button-link-directive'
import { InsertAssetImage } from '@/components/insert-asset-image'
import { textAlignmentPlugin } from '@/components/text-alignment-plugin'
import { TextAlignmentToggle } from '@/components/text-alignment-toggle'
import { removeMarkdownEscapes } from '@/lib/markdown'
import { useCallback, useEffect, useRef, useSyncExternalStore } from 'react'

const DARK_COLOR_SCHEME_QUERY = '(prefers-color-scheme: dark)'
const DARK_THEME_CLASS_NAME = 'dark-theme'
const POPOVER_ANCHOR_CONTAINER_CLASS_NAME = '[contain:layout]'
const PLAIN_LINE_BREAK = '\n'

const BASE_CONTENT_CLASS_NAME = 'px-2.5 py-2 text-base md:text-sm [&_a]:text-primary [&_a]:underline'

const VARIANT_MAP = {
  unstructured: {
    contentClassName: cn(
      BASE_CONTENT_CLASS_NAME,
      'min-h-40 leading-[1.7]',
      '[&>:first-child]:mt-0 [&_:is(h1,h2,h3,h4,h5,h6)]:mt-8 [&_:is(h2,h3,h4,h5,h6)]:font-bold [&_:is(h1,h2,h3,h4,h5,h6)+*]:mt-2.5',
      '[&_h1]:text-[51px] [&_h1]:leading-[1.15] [&_h1]:font-extrabold [&_h1]:tracking-tight',
      '[&_h2]:text-[22px] [&_h2]:leading-[1.3] [&_h2]:tracking-[-0.01em]',
      '[&_h3]:text-lg [&_h3]:leading-[1.35] [&_h4]:text-base [&_h4]:leading-[1.4]',
      '[&_h5]:text-sm [&_h5]:leading-[1.4] [&_h5]:font-semibold',
      '[&_h6]:text-xs [&_h6]:leading-[1.4] [&_h6]:font-semibold [&_h6]:tracking-[0.06em] [&_h6]:text-muted-foreground [&_h6]:uppercase',
      '[&_p]:mt-4 [&_ul]:mt-4 [&_ol]:mt-4 [&_blockquote]:mt-4',
      '[&_ul]:flex [&_ul]:list-disc [&_ul]:flex-col [&_ul]:gap-1.5 [&_ul]:pl-6 [&_ul]:marker:text-primary',
      '[&_ol]:flex [&_ol]:list-decimal [&_ol]:flex-col [&_ol]:gap-1.5 [&_ol]:pl-6 [&_ol]:marker:font-semibold [&_ol]:marker:text-primary',
      '[&_li>p]:mt-0',
      '[&_blockquote]:rounded-r-[10px] [&_blockquote]:border-l-4 [&_blockquote]:border-primary [&_blockquote]:bg-muted [&_blockquote]:px-5 [&_blockquote]:py-4 [&_blockquote>p:first-child]:mt-0',
      '[&_strong]:font-semibold [&_a]:font-medium [&_a]:underline-offset-2',
      '[&_img]:h-auto [&_img]:max-w-full [&_img]:rounded-[10px] [&_hr]:mt-8 [&_hr]:border-border',
      '[&_:is(th,td)_p]:mt-0',
      '[&_[style*="text-align:_center"]]:list-inside [&_[style*="text-align:_right"]]:list-inside',
    ),
    plugins: [
      headingsPlugin({
        allowedHeadingLevels: [1, 2, 3, 4, 5, 6],
      }),
      listsPlugin(),
      quotePlugin(),
      linkPlugin(),
      linkDialogPlugin(),
      imagePlugin(),
      thematicBreakPlugin(),
      tablePlugin(),
      directivesPlugin({
        directiveDescriptors: [buttonLinkDirectiveDescriptor],
        escapeUnknownTextDirectives: true,
      }),
      textAlignmentPlugin(),
      markdownShortcutPlugin(),
      toolbarPlugin({
        toolbarContents: () => (
          <>
            <UndoRedo />
            <Separator />
            <BoldItalicUnderlineToggles />
            <Separator />
            <ListsToggle />
            <Separator />
            <BlockTypeSelect />
            <Separator />
            <TextAlignmentToggle />
            <Separator />
            <CreateLink />
            <InsertButtonLink />
            <InsertAssetImage />
            <Separator />
            <InsertTable />
          </>
        ),
      }),
    ],
    toMarkdownOptions: undefined,
  },
  structured: {
    contentClassName: cn(
      BASE_CONTENT_CLASS_NAME,
      'min-h-40 leading-[1.7]',
      '[&>:first-child]:mt-0 [&_:is(h2,h3,h4,h5,h6)]:mt-8 [&_:is(h2,h3,h4,h5,h6)]:font-bold [&_:is(h2,h3,h4,h5,h6)+*]:mt-2.5',
      '[&_h2]:text-[22px] [&_h2]:leading-[1.3] [&_h2]:tracking-[-0.01em]',
      '[&_h3]:text-lg [&_h3]:leading-[1.35] [&_h4]:text-base [&_h4]:leading-[1.4]',
      '[&_h5]:text-sm [&_h5]:leading-[1.4] [&_h5]:font-semibold',
      '[&_h6]:text-xs [&_h6]:leading-[1.4] [&_h6]:font-semibold [&_h6]:tracking-[0.06em] [&_h6]:text-muted-foreground [&_h6]:uppercase',
      '[&_p]:mt-4 [&_ul]:mt-4 [&_ol]:mt-4 [&_blockquote]:mt-4',
      '[&_ul]:flex [&_ul]:list-disc [&_ul]:flex-col [&_ul]:gap-1.5 [&_ul]:pl-6 [&_ul]:marker:text-primary',
      '[&_ol]:flex [&_ol]:list-decimal [&_ol]:flex-col [&_ol]:gap-1.5 [&_ol]:pl-6 [&_ol]:marker:font-semibold [&_ol]:marker:text-primary',
      '[&_li>p]:mt-0',
      '[&_blockquote]:rounded-r-[10px] [&_blockquote]:border-l-4 [&_blockquote]:border-primary [&_blockquote]:bg-muted [&_blockquote]:px-5 [&_blockquote]:py-4 [&_blockquote>p:first-child]:mt-0',
      '[&_strong]:font-semibold [&_a]:font-medium [&_a]:underline-offset-2',
      '[&_img]:h-auto [&_img]:max-w-full [&_img]:rounded-[10px] [&_hr]:mt-8 [&_hr]:border-border',
    ),
    plugins: [
      headingsPlugin({
        allowedHeadingLevels: [2, 3, 4, 5, 6],
      }),
      listsPlugin(),
      quotePlugin(),
      linkPlugin(),
      linkDialogPlugin(),
      imagePlugin(),
      thematicBreakPlugin(),
      markdownShortcutPlugin(),
      toolbarPlugin({
        toolbarContents: () => (
          <>
            <UndoRedo />
            <Separator />
            <BoldItalicUnderlineToggles />
            <Separator />
            <ListsToggle />
            <Separator />
            <BlockTypeSelect />
            <Separator />
            <CreateLink />
            <InsertAssetImage />
          </>
        ),
      }),
    ],
    toMarkdownOptions: undefined,
  },
  'form-paragraphs': {
    contentClassName: cn(BASE_CONTENT_CLASS_NAME, 'min-h-24'),
    plugins: [
      linkPlugin(),
      linkDialogPlugin({ showLinkTitleField: false }),
      toolbarPlugin({
        toolbarContents: () => (
          <>
            <UndoRedo />
            <Separator />
            <CreateLink />
          </>
        ),
      }),
    ],
    toMarkdownOptions: {
      handlers: { break: () => PLAIN_LINE_BREAK },
    },
  },
}

function subscribeToColorScheme(onChange: () => void) {
  const mediaQuery = window.matchMedia(DARK_COLOR_SCHEME_QUERY)
  mediaQuery.addEventListener('change', onChange)
  return () => mediaQuery.removeEventListener('change', onChange)
}

function isDarkColorScheme() {
  return window.matchMedia(DARK_COLOR_SCHEME_QUERY).matches
}

interface MarkdownEditorProps {
  markdown: string
  onChange: (markdown: string) => void
  variant: 'unstructured' | 'structured' | 'form-paragraphs'
  overlayContainer?: HTMLElement | null
  disabled?: boolean
  invalid?: boolean
}

export function MarkdownEditor({
  markdown,
  onChange,
  variant,
  overlayContainer,
  disabled,
  invalid,
}: MarkdownEditorProps) {
  const isDark = useSyncExternalStore(subscribeToColorScheme, isDarkColorScheme)
  const editorRef = useRef<MDXEditorMethods>(null)
  const lastEmittedMarkdownRef = useRef(markdown)

  useEffect(() => {
    if (markdown !== lastEmittedMarkdownRef.current) {
      lastEmittedMarkdownRef.current = markdown
      editorRef.current?.setMarkdown(markdown)
    }
  }, [markdown])

  const handleChange = useCallback(
    (changedMarkdown: string) => {
      const emittedMarkdown = variant === 'form-paragraphs' ? removeMarkdownEscapes(changedMarkdown) : changedMarkdown
      lastEmittedMarkdownRef.current = emittedMarkdown
      onChange(emittedMarkdown)
    },
    [variant, onChange],
  )

  return (
    <div
      className={cn(
        'w-full rounded-lg border border-input focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50',
        invalid && 'border-destructive ring-3 ring-destructive/20 dark:border-destructive/50 dark:ring-destructive/40',
        disabled && 'cursor-not-allowed opacity-50',
      )}>
      <div className={POPOVER_ANCHOR_CONTAINER_CLASS_NAME}>
        <MDXEditor
          ref={editorRef}
          className={isDark ? DARK_THEME_CLASS_NAME : undefined}
          contentEditableClassName={VARIANT_MAP[variant].contentClassName}
          markdown={markdown}
          onChange={handleChange}
          readOnly={disabled}
          plugins={VARIANT_MAP[variant].plugins}
          toMarkdownOptions={VARIANT_MAP[variant].toMarkdownOptions}
          overlayContainer={overlayContainer}
        />
      </div>
    </div>
  )
}
