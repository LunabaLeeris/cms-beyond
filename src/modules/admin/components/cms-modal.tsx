'use client';

import * as React from 'react';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

export type CmsModalSize = 'sm' | 'md' | 'lg' | 'xl';

export interface CmsModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  badge?: React.ReactNode;
  headerActions?: React.ReactNode;
  footer?: React.ReactNode;
  size?: CmsModalSize;
  ariaLabel?: string;
  closeLabel?: string;
  zIndexClass?: string;
  closeOnEscape?: boolean;
  closeOnBackdrop?: boolean;
  isOccluded?: boolean;
  children: React.ReactNode;
}

const SIZE_CLASSES: Record<CmsModalSize, string> = {
  sm: 'max-w-md',
  md: 'max-w-2xl',
  lg: 'max-w-3xl',
  xl: 'max-w-4xl',
};

export function CmsModal({
  open,
  onClose,
  title,
  subtitle,
  badge,
  headerActions,
  footer,
  size = 'lg',
  ariaLabel,
  closeLabel = 'Close dialog',
  zIndexClass = 'z-40',
  closeOnEscape = true,
  closeOnBackdrop = true,
  isOccluded = false,
  children,
}: CmsModalProps) {
  React.useEffect(() => {
    if (!open) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  React.useEffect(() => {
    if (!open || !closeOnEscape || isOccluded) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onClose();
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, closeOnEscape, isOccluded, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={ariaLabel ?? title}
      aria-hidden={isOccluded || undefined}
      onClick={() => {
        if (closeOnBackdrop && !isOccluded) {
          onClose();
        }
      }}
      className={cn(
        'fixed inset-0 flex items-center justify-center bg-[#040A38]/55 p-4 backdrop-blur-xs sm:p-6',
        zIndexClass,
      )}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={cn(
          'flex max-h-[90vh] w-full flex-col overflow-hidden rounded-2xl border border-[#CBD5E1] bg-white shadow-2xl',
          SIZE_CLASSES[size],
        )}
      >
        {/* Sticky Modal Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] bg-white px-6 py-4">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="truncate text-base font-bold tracking-tight text-[#040A38] sm:text-lg">
                {title}
              </h2>
              {badge}
            </div>
            {subtitle ? <p className="mt-0.5 text-xs text-[#4B5563]">{subtitle}</p> : null}
          </div>

          <div className="flex items-center gap-2">
            {headerActions}
            <button
              type="button"
              aria-label={closeLabel}
              onClick={onClose}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E2E8F0] bg-white text-[#4B5563] transition-colors hover:border-[#040A38] hover:bg-[#F4F6FA] hover:text-[#040A38]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Modal Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>

        {/* Optional Sticky Modal Footer */}
        {footer ? (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E2E8F0] bg-[#F8FAFC] px-6 py-3.5">
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  );
}
