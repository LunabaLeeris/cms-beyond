'use client';

import * as React from 'react';
import { ArrowDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { FaqItem } from '@/modules/settings/faq-config';

export interface FaqAccordionItemProps {
  item: FaqItem;
  isOpen: boolean;
  onToggle: () => void;
  compact?: boolean;
}

/**
 * Single minimal editorial FAQ row:
 * Uppercase Space Navy question + clean down/up arrow + crisp 1px hairline directly beneath
 * the question (separating question from expanded answer).
 */
export function FaqAccordionItem({
  item,
  isOpen,
  onToggle,
  compact = false,
}: FaqAccordionItemProps) {
  const answerId = `faq-answer-${item.id}`;
  const buttonId = `faq-trigger-${item.id}`;

  return (
    <div className={cn('pt-5', isOpen && 'pb-5')}>
      <button
        id={buttonId}
        type="button"
        aria-expanded={isOpen}
        aria-controls={answerId}
        onClick={onToggle}
        className="group flex w-full items-start justify-between gap-6 pb-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2ED45A] focus-visible:ring-offset-4"
      >
        <span
          className={cn(
            'font-medium uppercase leading-[1.5] tracking-[0.025em] text-[#040A38] transition-colors group-hover:text-[#0B1554]',
            compact ? 'text-[15px]' : 'text-base sm:text-[17px]',
          )}
        >
          {item.question}
        </span>

        <ArrowDown
          aria-hidden="true"
          className={cn(
            'mt-1 h-[18px] w-[18px] shrink-0 text-[#040A38] transition-transform duration-200',
            isOpen && 'rotate-180',
          )}
        />
      </button>

      {/* Crisp 1px architectural hairline sits directly below the question */}
      <div className="h-px w-full bg-[#040A38]/45" />

      {isOpen ? (
        <div
          id={answerId}
          role="region"
          aria-labelledby={buttonId}
          className="pt-4 text-[15px] leading-[1.7] text-[#4B5563]"
        >
          {item.answer}
        </div>
      ) : null}
    </div>
  );
}

export interface FaqCategoryGroupProps {
  category: string;
  items: FaqItem[];
  openIds: ReadonlySet<string>;
  onToggleId: (id: string) => void;
  compact?: boolean;
}

export function FaqCategoryGroup({
  category,
  items,
  openIds,
  onToggleId,
  compact = false,
}: FaqCategoryGroupProps) {
  return (
    <div className="space-y-2">
      <h3
        className={cn(
          'pb-1 font-medium uppercase tracking-[0.04em] text-[#040A38]',
          compact ? 'text-xl' : 'text-2xl sm:text-[26px]',
        )}
      >
        {category}
      </h3>

      <div>
        {items.map((item) => (
          <FaqAccordionItem
            key={item.id}
            item={item}
            isOpen={openIds.has(item.id)}
            onToggle={() => onToggleId(item.id)}
            compact={compact}
          />
        ))}
      </div>
    </div>
  );
}
