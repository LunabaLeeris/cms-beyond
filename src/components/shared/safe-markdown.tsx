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
    <div className={cn('space-y-4 text-[15px] leading-7 text-[#334155]', className)}>
      <ReactMarkdown
        urlTransform={safeMarkdownUrlTransform}
        components={{
          h1: ({ children }) => (
            <h2 className="mt-7 text-2xl font-bold tracking-[-0.02em] text-[#040A38]">
              {children}
            </h2>
          ),
          h2: ({ children }) => (
            <h2 className="mt-7 text-xl font-bold tracking-[-0.015em] text-[#040A38]">
              {children}
            </h2>
          ),
          h3: ({ children }) => (
            <h3 className="mt-5 text-lg font-bold text-[#040A38]">{children}</h3>
          ),
          p: ({ children }) => <p className="text-[15px] leading-7 text-[#334155]">{children}</p>,
          ul: ({ children }) => (
            <ul className="list-disc space-y-2 pl-5 text-[15px] leading-7 text-[#334155] marker:text-[#2ED45A]">
              {children}
            </ul>
          ),
          ol: ({ children }) => (
            <ol className="list-decimal space-y-2 pl-5 text-[15px] leading-7 text-[#334155] marker:font-semibold marker:text-[#040A38]">
              {children}
            </ol>
          ),
          li: ({ children }) => <li>{children}</li>,
          blockquote: ({ children }) => (
            <blockquote className="rounded-r-xl border border-[#E2E8F0] border-l-4 border-l-[#2ED45A] bg-[#F4F6FA] px-5 py-4 text-sm text-[#040A38]">
              {children}
            </blockquote>
          ),
          strong: ({ children }) => (
            <strong className="font-semibold text-[#040A38]">{children}</strong>
          ),
          code: ({ children }) => (
            <code className="rounded-md border border-[#E2E8F0] bg-[#F4F6FA] px-1.5 py-0.5 font-mono text-xs text-[#040A38]">
              {children}
            </code>
          ),
          a: ({ href, children }) => {
            if (!href || !isSafeUrl(href)) {
              return <span className="text-[#334155]">{children}</span>;
            }
            const isExternal = href.startsWith('http://') || href.startsWith('https://');
            return (
              <a
                href={href}
                target={isExternal ? '_blank' : undefined}
                rel={isExternal ? 'noopener noreferrer' : undefined}
                className="font-semibold text-[#040A38] underline decoration-[#2ED45A] decoration-2 underline-offset-4 transition-colors hover:text-[#14532D]"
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
