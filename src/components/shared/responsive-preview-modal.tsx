'use client';

import * as React from 'react';
import { Monitor, Smartphone, Tablet, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

export type PreviewViewport = 'desktop' | 'tablet' | 'mobile';

export interface PreviewViewModeOption {
  id: string;
  label: string;
}

export interface ResponsivePreviewModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  viewModes?: PreviewViewModeOption[];
  activeViewMode?: string;
  onViewModeChange?: (modeId: string) => void;
  children: (viewport: PreviewViewport) => React.ReactNode;
}

const VIEWPORTS: Array<{
  id: PreviewViewport;
  label: string;
  widthLabel: string;
  maxWidthClass: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: 'desktop',
    label: 'Desktop',
    widthLabel: '1200px',
    maxWidthClass: 'w-full max-w-[1200px]',
    icon: Monitor,
  },
  {
    id: 'tablet',
    label: 'Tablet',
    widthLabel: '768px',
    maxWidthClass: 'w-full max-w-[768px]',
    icon: Tablet,
  },
  {
    id: 'mobile',
    label: 'Mobile',
    widthLabel: '390px',
    maxWidthClass: 'w-full max-w-[390px]',
    icon: Smartphone,
  },
];

export function ResponsivePreviewModal({
  open,
  onClose,
  title,
  subtitle = 'Live draft preview — unsaved changes are reflected immediately',
  viewModes,
  activeViewMode,
  onViewModeChange,
  children,
}: ResponsivePreviewModalProps) {
  const [viewport, setViewport] = React.useState<PreviewViewport>('desktop');

  React.useEffect(() => {
    if (!open) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onClose();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const activeConfig = VIEWPORTS.find((v) => v.id === viewport) ?? VIEWPORTS[0]!;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-50 flex flex-col bg-[#040A38]/65 p-3 backdrop-blur-xs sm:p-5"
      onClick={onClose}
    >
      <div
        className="mx-auto flex h-full w-full max-w-[1380px] flex-col overflow-hidden rounded-2xl border border-[#CBD5E1] bg-[#F4F6FA] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Preview Top Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] bg-white px-4 py-3 sm:px-5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="truncate text-sm font-bold text-[#040A38] sm:text-base">{title}</h2>
              <Badge variant="success" className="font-mono text-[10px]">
                LIVE PREVIEW
              </Badge>
            </div>
            <p className="truncate text-[11px] text-[#4B5563]">{subtitle}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Optional View Mode Toggle (e.g. Landing Card vs Detail Page) */}
            {viewModes && viewModes.length > 0 && onViewModeChange ? (
              <div
                role="tablist"
                aria-label="Preview view mode"
                className="flex items-center rounded-lg border border-[#E2E8F0] bg-[#F4F6FA] p-0.5"
              >
                {viewModes.map((mode) => {
                  const selected = activeViewMode === mode.id;
                  return (
                    <button
                      key={mode.id}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() => onViewModeChange(mode.id)}
                      className={cn(
                        'rounded-md px-2.5 py-1 text-xs font-semibold transition-colors',
                        selected
                          ? 'bg-[#040A38] text-white'
                          : 'text-[#4B5563] hover:text-[#040A38]',
                      )}
                    >
                      {mode.label}
                    </button>
                  );
                })}
              </div>
            ) : null}

            {/* Device Viewport Switcher */}
            <div
              role="group"
              aria-label="Preview device viewport"
              className="flex items-center rounded-lg border border-[#E2E8F0] bg-[#F4F6FA] p-0.5"
            >
              {VIEWPORTS.map((vp) => {
                const Icon = vp.icon;
                const active = viewport === vp.id;
                return (
                  <button
                    key={vp.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setViewport(vp.id)}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors',
                      active
                        ? 'bg-[#040A38] text-white'
                        : 'text-[#4B5563] hover:text-[#040A38]',
                    )}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{vp.label}</span>
                  </button>
                );
              })}
            </div>

            <span className="hidden rounded-md border border-[#E2E8F0] bg-[#F4F6FA] px-2.5 py-1 font-mono text-[11px] font-medium text-[#4B5563] md:inline-block">
              {activeConfig.widthLabel}
            </span>

            <button
              type="button"
              aria-label="Close preview"
              onClick={onClose}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#CBD5E1] bg-white text-[#040A38] transition-colors hover:bg-[#F4F6FA]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Centered Device Frame Canvas */}
        <div className="flex-1 overflow-auto bg-[#E2E8F0]/70 p-4 sm:p-6">
          <div
            data-preview-viewport={viewport}
            className={cn(
              'mx-auto overflow-hidden rounded-2xl border border-[#CBD5E1] bg-white shadow-xl transition-all duration-200',
              activeConfig.maxWidthClass,
            )}
          >
            {/* Browser/Device Chrome Bar */}
            <div className="flex items-center justify-between border-b border-[#E2E8F0] bg-[#F4F6FA] px-4 py-2 text-[11px] text-[#4B5563]">
              <div className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#CBD5E1]" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#CBD5E1]" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#CBD5E1]" />
              </div>
              <span className="font-mono text-[10px] font-medium text-[#040A38]">
                {activeConfig.label} ({activeConfig.widthLabel})
              </span>
              <span className="text-[10px] font-semibold text-[#4B5563]">Beyond AI University</span>
            </div>

            {/* Rendered Preview Content */}
            <div className="bg-white text-[#040A38]">{children(viewport)}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
