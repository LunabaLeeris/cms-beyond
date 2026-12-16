'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';
import { DEFAULT_FAQ_ITEMS, type FaqItem } from '@/modules/settings/faq-config';
import { FaqCategoryGroup } from './faq-accordion';

export interface FaqSectionProps {
  heading?: string | null;
  subtitle?: string | null;
  items?: FaqItem[];
  /** Optional simulated viewport for CMS responsive previews */
  previewViewport?: 'desktop' | 'tablet' | 'mobile';
}

interface GroupedCategory {
  category: string;
  items: FaqItem[];
}

function groupFaqItems(items: FaqItem[]): GroupedCategory[] {
  const map = new Map<string, FaqItem[]>();
  for (const item of items) {
    const key = item.category.trim().toUpperCase() || 'GENERAL';
    const list = map.get(key);
    if (list) {
      list.push(item);
    } else {
      map.set(key, [item]);
    }
  }
  return Array.from(map.entries()).map(([category, grouped]) => ({
    category,
    items: grouped,
  }));
}

export function FaqSection({
  heading,
  subtitle,
  items,
  previewViewport,
}: FaqSectionProps) {
  const effectiveItems = items ?? DEFAULT_FAQ_ITEMS;
  const groups = React.useMemo(() => groupFaqItems(effectiveItems), [effectiveItems]);
  const [openIds, setOpenIds] = React.useState<Set<string>>(() => new Set());

  const isMobilePreview = previewViewport === 'mobile';
  const displayHeading = heading?.trim() || 'Common questions before we chat';
  const displayEyebrow = subtitle?.trim() || 'Frequently Asked Questions';

  function handleToggle(id: string) {
    setOpenIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }

  if (effectiveItems.length === 0) {
    return null;
  }

  return (
    <section
      id="faq"
      data-section-key="FAQ"
      className="border-t border-[#040A38]/15 bg-white text-[#040A38]"
    >
      <div
        className={cn(
          'mx-auto max-w-[920px]',
          previewViewport
            ? isMobilePreview
              ? 'px-5 py-12'
              : 'px-10 py-16'
            : 'px-5 py-16 sm:px-10 lg:py-24',
        )}
      >
        <div className="mb-10 space-y-2">
          <p className="font-mono text-[11px] font-bold uppercase tracking-[0.12em] text-[#14532D]">
            {displayEyebrow}
          </p>
          <h2
            className={cn(
              'font-bold tracking-[-0.02em] text-[#040A38]',
              isMobilePreview ? 'text-2xl' : 'text-3xl sm:text-[34px]',
            )}
          >
            {displayHeading}
          </h2>
        </div>

        <div className="space-y-12">
          {groups.map((group) => (
            <FaqCategoryGroup
              key={group.category}
              category={group.category}
              items={group.items}
              openIds={openIds}
              onToggleId={handleToggle}
              compact={isMobilePreview}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
