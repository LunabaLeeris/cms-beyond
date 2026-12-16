import * as React from 'react';
import { cn } from '@/lib/utils';

const TWINKLE_TOKEN_REGEX = /<twinkle>([^<]{1,120})<\/twinkle>/gi;

/**
 * Removes <twinkle>...</twinkle> markup for plain-text contexts like SEO metadata.
 */
export function stripTwinkleTags(text: string): string {
  return text.replace(TWINKLE_TOKEN_REGEX, '$1');
}

function SparkleStar({
  className,
  color,
}: {
  className?: string;
  color: string;
}) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      fill="none"
      className={cn('pointer-events-none select-none', className)}
    >
      <path
        d="M8 0.5C8.35 4.4 11.6 7.65 15.5 8C11.6 8.35 8.35 11.6 8 15.5C7.65 11.6 4.4 8.35 0.5 8C4.4 7.65 7.65 4.4 8 0.5Z"
        fill={color}
      />
    </svg>
  );
}

export interface TwinkleTextProps {
  text: string;
  /** 'LIGHT' renders sparkles for dark hero backgrounds; 'DARK' renders for light backgrounds */
  tone?: 'LIGHT' | 'DARK';
  compact?: boolean;
}

/**
 * XSS-safe inline text renderer that turns explicit `<twinkle>word</twinkle>` tokens
 * into softly highlighted words accented with twinkling 4-point SVG stars.
 * All other HTML tags remain escaped as literal React text nodes.
 */
export function TwinkleText({
  text,
  tone = 'LIGHT',
  compact = false,
}: TwinkleTextProps) {
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let matchIndex = 0;

  const matcher = new RegExp(TWINKLE_TOKEN_REGEX.source, 'gi');
  let match: RegExpExecArray | null = matcher.exec(text);

  while (match !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }

    const highlighted = match[1] ?? '';
    const primaryStar = tone === 'LIGHT' ? '#FDE68A' : '#040A38';
    const secondaryStar = tone === 'LIGHT' ? '#FFFFFF' : '#2ED45A';

    parts.push(
      <span
        key={`twinkle-${matchIndex}`}
        data-twinkle="true"
        className={cn(
          'relative inline-block px-0.5 font-semibold',
          tone === 'LIGHT'
            ? 'text-white [text-shadow:0_0_18px_rgba(253,230,138,0.45)]'
            : 'text-[#040A38]',
        )}
      >
        <span className="relative z-10">{highlighted}</span>

        {/* Soft luminous underline accent */}
        <span
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute inset-x-0 bottom-0 h-[2px] rounded-full',
            tone === 'LIGHT'
              ? 'bg-gradient-to-r from-transparent via-[#FDE68A]/75 to-transparent'
              : 'bg-gradient-to-r from-transparent via-[#2ED45A] to-transparent',
          )}
        />

        {/* 3 Asynchronous 4-Point Twinkle Sparkles */}
        <SparkleStar
          color={primaryStar}
          className={cn(
            'animate-twinkle-a absolute',
            compact ? '-right-2 -top-1.5 h-2.5 w-2.5' : '-right-2.5 -top-2 h-3.5 w-3.5',
          )}
        />
        <SparkleStar
          color={secondaryStar}
          className={cn(
            'animate-twinkle-b absolute',
            compact ? '-left-1.5 -top-1 h-2 w-2' : '-left-2 -top-1.5 h-2.5 w-2.5',
          )}
        />
        <SparkleStar
          color={primaryStar}
          className={cn(
            'animate-twinkle-c absolute',
            compact ? '-bottom-1 right-1 h-1.5 w-1.5' : '-bottom-1.5 right-1.5 h-2 w-2',
          )}
        />
      </span>,
    );

    lastIndex = match.index + match[0].length;
    matchIndex += 1;
    match = matcher.exec(text);
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }

  return <>{parts}</>;
}
