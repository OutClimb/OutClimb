import { cn } from 'cn'
import Markdown, { type Components } from 'react-markdown'
import rehypeRaw from 'rehype-raw'
import rehypeSanitize, { defaultSchema } from 'rehype-sanitize'
import remarkGfm from 'remark-gfm'

const TASK_LIST_CLASS = 'contains-task-list'
const TASK_LIST_ITEM_CLASS = 'task-list-item'

const SANITIZE_SCHEMA = {
  ...defaultSchema,
  tagNames: [...(defaultSchema.tagNames ?? []), 'u'],
}

const HEADING_CLASS = 'mt-8 font-bold text-ink'
const BLOCK_CLASS = 'mt-4'

const MARKDOWN_COMPONENTS: Components = {
  h2: ({ node: _node, ...props }) => (
    <h2 className={cn(HEADING_CLASS, 'text-[22px] leading-[1.3] tracking-[-0.01em]')} {...props} />
  ),
  h3: ({ node: _node, ...props }) => <h3 className={cn(HEADING_CLASS, 'text-lg leading-[1.35]')} {...props} />,
  h4: ({ node: _node, ...props }) => <h4 className={cn(HEADING_CLASS, 'text-base leading-[1.4]')} {...props} />,
  h5: ({ node: _node, ...props }) => (
    <h5 className={cn(HEADING_CLASS, 'text-sm leading-[1.4] font-semibold')} {...props} />
  ),
  h6: ({ node: _node, ...props }) => (
    <h6
      className={cn(HEADING_CLASS, 'text-xs leading-[1.4] font-semibold tracking-[0.06em] text-ink-muted uppercase')}
      {...props}
    />
  ),
  p: ({ node: _node, ...props }) => <p className={BLOCK_CLASS} {...props} />,
  blockquote: ({ node: _node, ...props }) => (
    <blockquote
      className={cn(
        BLOCK_CLASS,
        'rounded-r-[10px] border-l-4 border-highlight bg-chip px-5 py-4 [&>p:first-child]:mt-0',
      )}
      {...props}
    />
  ),
  ul: ({ node: _node, className, ...props }) => (
    <ul
      className={cn(
        BLOCK_CLASS,
        'flex flex-col gap-1.5',
        className?.includes(TASK_LIST_CLASS) ? 'list-none' : 'list-disc pl-6 marker:text-highlight',
        className,
      )}
      {...props}
    />
  ),
  ol: ({ node: _node, className, ...props }) => (
    <ol
      className={cn(
        BLOCK_CLASS,
        'flex list-decimal flex-col gap-1.5 pl-6 marker:font-semibold marker:text-brand',
        className,
      )}
      {...props}
    />
  ),
  li: ({ node: _node, className, ...props }) => (
    <li
      className={cn(className?.includes(TASK_LIST_ITEM_CLASS) && 'flex items-start gap-2.5', '[&>p]:mt-0', className)}
      {...props}
    />
  ),
  input: ({ node: _node, ...props }) => <input className="mt-[0.4em] size-4 shrink-0 accent-brand" {...props} />,
  a: ({ node: _node, ...props }) => (
    <a className="font-medium text-brand underline underline-offset-2 hover:text-tint-ink" {...props} />
  ),
  strong: ({ node: _node, ...props }) => <strong className="font-semibold text-ink" {...props} />,
  em: ({ node: _node, ...props }) => <em className="italic" {...props} />,
  u: ({ node: _node, ...props }) => <u className="underline underline-offset-2" {...props} />,
  img: ({ node: _node, alt, ...props }) => (
    <img className="mt-4 h-auto max-w-full rounded-[10px]" alt={alt ?? ''} {...props} />
  ),
  hr: ({ node: _node, ...props }) => <hr className="mt-8 border-line" {...props} />,
}

interface EventMarkdownProps {
  markdown: string
  className?: string
}

export function EventMarkdown({ markdown, className }: EventMarkdownProps) {
  return (
    <div
      className={cn(
        '[&>:first-child]:mt-0 [&>:is(h2,h3,h4,h5,h6)+*]:mt-2.5',
        'text-[15px] leading-[1.7] text-prose md:text-base',
        className,
      )}>
      <Markdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeRaw, [rehypeSanitize, SANITIZE_SCHEMA]]}
        components={MARKDOWN_COMPONENTS}>
        {markdown}
      </Markdown>
    </div>
  )
}
