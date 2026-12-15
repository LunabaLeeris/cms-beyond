import ReactMarkdown from 'react-markdown';
import { cn } from '@/lib/utils';
import { isSafeUrl } from '@/lib/validation/url';

export interface SafeMarkdownProps {
  content: string;
  className?: string;
}

function safeMarkdownUrlTransform(url: string): string {
  return isSafeUrl(url) ? url.trim() : '';
}

/**
 * Renders CMS Markdown safely without raw HTML parsing (no rehype-raw, zero dangerouslySetInnerHTML).
 * Dangerous link protocols (javascript:, data:, vbscript:) are stripped before rendering.
 */
export function SafeMarkdown({ content, className }: SafeMarkdownProps) {
  return (
    <div className={cn('space-y-4 text-[15px] leading-7 text-zinc-700', className)}>
      <ReactMarkdown
        urlTransform={safeMarkdownUrlTransform}
        components={{
          h1: ({ children }) => (
            <h2 className="mt-6 text-2xl font-bold tracking-tight text-zinc-900">{children}</h2>
          ),
          h2: ({ children }) => (
            <h2 className="mt-6 text-xl font-bold tracking-tight text-zinc-900">{children}</h2>
          ),
          h3: ({ children }) => (
            <h3 className="mt-5 text-lg font-semibold text-zinc-900">{children}</h3>
          ),
          p: ({ children }) => <p className="text-[15px] leading-7 text-zinc-700">{children}</p>,
          ul: ({ children }) => (
            <ul className="list-disc space-y-2 pl-5 text-sm leading-6 text-zinc-800">{children}</ul>
          ),
          ol: ({ children }) => (
            <ol className="list-decimal space-y-2 pl-5 text-sm leading-6 text-zinc-800">
              {children}
            </ol>
          ),
          li: ({ children }) => <li>{children}</li>,
          blockquote: ({ children }) => (
            <blockquote className="rounded-md border border-l-4 border-zinc-400 bg-zinc-50 px-5 py-4 text-sm text-zinc-700">
              {children}
            </blockquote>
          ),
          strong: ({ children }) => <strong className="font-semibold text-zinc-900">{children}</strong>,
          code: ({ children }) => (
            <code className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-xs text-zinc-900">
              {children}
            </code>
          ),
          a: ({ href, children }) => {
            if (!href || !isSafeUrl(href)) {
              return <span className="text-zinc-700">{children}</span>;
            }
            const isExternal = href.startsWith('http://') || href.startsWith('https://');
            return (
              <a
                href={href}
                target={isExternal ? '_blank' : undefined}
                rel={isExternal ? 'noopener noreferrer' : undefined}
                className="font-medium text-zinc-900 underline underline-offset-4 hover:text-zinc-600"
              >
                {children}
              </a>
            );
          },
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
