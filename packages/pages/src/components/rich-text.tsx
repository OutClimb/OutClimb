import { cn } from 'cn'
import Markdown, { defaultUrlTransform, type Components } from 'react-markdown'
import rehypeRaw from 'rehype-raw'
import rehypeSanitize, { defaultSchema } from 'rehype-sanitize'
import remarkDirective from 'remark-directive'
import remarkGfm from 'remark-gfm'
import { BUTTON_LINK_CLASS, BUTTON_VARIANT_CLASSES } from '@/lib/button-classes'
import { remarkButtonLinks } from '@/lib/remark-button-links'
import { remarkTextAlignment } from '@/lib/remark-text-alignment'

const PHONE_URL_PREFIX = 'tel:'
const TASK_LIST_CLASS = 'contains-task-list'
const TASK_LIST_ITEM_CLASS = 'task-list-item'

const ALIGNABLE_TAG_NAMES = ['p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'ul', 'ol', 'blockquote']
const ALIGNMENT_CLASS = cn(
  '[&_[data-text-align=center]]:list-inside [&_[data-text-align=center]]:text-center [&_[data-text-align=center]_img]:mx-auto',
  '[&_[data-text-align=right]]:list-inside [&_[data-text-align=right]]:text-right [&_[data-text-align=right]_img]:ml-auto',
)

function allowTextAlignment(attributes: NonNullable<typeof defaultSchema.attributes>) {
  return Object.fromEntries(
    ALIGNABLE_TAG_NAMES.map((tagName) => [tagName, [...(attributes[tagName] ?? []), 'dataTextAlign']]),
  )
}

const SANITIZE_SCHEMA = {
  ...defaultSchema,
  tagNames: [...(defaultSchema.tagNames ?? []), 'u'],
  attributes: {
    ...defaultSchema.attributes,
    ...allowTextAlignment(defaultSchema.attributes ?? {}),
    a: [...(defaultSchema.attributes?.a ?? []), 'dataButtonVariant'],
  },
  protocols: {
    ...defaultSchema.protocols,
    href: [...(defaultSchema.protocols?.href ?? []), 'tel'],
  },
}

const HEADING_CLASS = 'mt-8 font-bold text-(--section-heading)'
const BLOCK_CLASS = 'mt-4'
const TABLE_CELL_CLASS = 'border border-(--section-line) px-3 py-2 text-left align-top'
const LINK_CLASS = 'font-medium text-(--section-link) underline underline-offset-2 hover:opacity-80'
const MARKDOWN_COMPONENTS: Components = {
  h1: ({ node: _node, ...props }) => (
    <h1
      className={cn(HEADING_CLASS, 'text-[1.875rem] leading-[1.15] font-extrabold tracking-tight md:text-5xl')}
      {...props}
    />
  ),
  h2: ({ node: _node, ...props }) => (
    <h2 className={cn(HEADING_CLASS, 'text-[22px] leading-[1.3] tracking-[-0.01em]')} {...props} />
  ),
  h3: ({ node: _node, ...props }) => <h3 className={cn(HEADING_CLASS, 'text-lg leading-[1.35]')} {...props} />,
  h4: ({ node: _node, ...props }) => <h4 className={cn(HEADING_CLASS, 'text-base leading-[1.4]')} {...props} />,
  h5: ({ node: _node, ...props }) => (
    <h5 className={cn(HEADING_CLASS, 'text-sm leading-[1.4] font-semibold')} {...props} />
  ),
  h6: ({ node: _node, ...props }) => (
    <h6 className={cn(HEADING_CLASS, 'text-xs leading-[1.4] font-semibold tracking-[0.06em] uppercase')} {...props} />
  ),
  p: ({ node: _node, ...props }) => <p className={BLOCK_CLASS} {...props} />,
  blockquote: ({ node: _node, ...props }) => (
    <blockquote
      className={cn(
        BLOCK_CLASS,
        'rounded-r-[10px] border-l-4 border-highlight bg-(--section-surface) px-5 py-4 [&>p:first-child]:mt-0',
      )}
      {...props}
    />
  ),
  ul: ({ node: _node, className, ...props }) => (
    <ul
      className={cn(
        BLOCK_CLASS,
        'flex flex-col gap-1.5',
        className?.includes(TASK_LIST_CLASS) ? 'list-none' : 'list-disc pl-6',
        className,
      )}
      {...props}
    />
  ),
  ol: ({ node: _node, className, ...props }) => (
    <ol className={cn(BLOCK_CLASS, 'flex list-decimal flex-col gap-1.5 pl-6', className)} {...props} />
  ),
  li: ({ node: _node, className, ...props }) => (
    <li
      className={cn(className?.includes(TASK_LIST_ITEM_CLASS) && 'flex items-start gap-2.5', '[&>p]:mt-0', className)}
      {...props}
    />
  ),
  input: ({ node: _node, ...props }) => <input className="mt-[0.4em] size-4 shrink-0 accent-brand" {...props} />,
  a: ({ node, ...props }) => {
    const buttonVariant = node?.properties.dataButtonVariant
    const className =
      typeof buttonVariant === 'string' ? cn(BUTTON_LINK_CLASS, BUTTON_VARIANT_CLASSES[buttonVariant]) : LINK_CLASS

    return <a className={className} {...props} />
  },
  strong: ({ node: _node, ...props }) => <strong className="font-semibold text-(--section-heading)" {...props} />,
  em: ({ node: _node, ...props }) => <em className="italic" {...props} />,
  u: ({ node: _node, ...props }) => <u className="underline underline-offset-2" {...props} />,
  img: ({ node: _node, alt, ...props }) => (
    <img className="mt-4 h-auto max-w-full rounded-[10px]" alt={alt ?? ''} {...props} />
  ),
  table: ({ node: _node, ...props }) => (
    <div className={cn(BLOCK_CLASS, 'overflow-x-auto')}>
      <table className="w-full border-collapse" {...props} />
    </div>
  ),
  th: ({ node: _node, ...props }) => <th className={cn(TABLE_CELL_CLASS, 'font-semibold')} {...props} />,
  td: ({ node: _node, ...props }) => <td className={TABLE_CELL_CLASS} {...props} />,
  hr: ({ node: _node, ...props }) => <hr className="mt-8 border-(--section-line)" {...props} />,
}

const transformUrl = (url: string) => (url.startsWith(PHONE_URL_PREFIX) ? url : defaultUrlTransform(url))

export function RichText({ markdown, className }: { markdown: string; className?: string }) {
  return (
    <div
      className={cn(
        '[&>:first-child]:mt-0 [&>:is(h1,h2,h3,h4,h5,h6)+*]:mt-2.5',
        'text-[15px] leading-[1.7] text-(--section-text) md:text-base',
        ALIGNMENT_CLASS,
        className,
      )}>
      <Markdown
        remarkPlugins={[remarkGfm, remarkDirective, remarkTextAlignment, remarkButtonLinks]}
        rehypePlugins={[rehypeRaw, [rehypeSanitize, SANITIZE_SCHEMA]]}
        components={MARKDOWN_COMPONENTS}
        urlTransform={transformUrl}>
        {markdown}
      </Markdown>
    </div>
  )
}
