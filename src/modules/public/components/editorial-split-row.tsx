import * as React from 'react';
import { cn } from '@/lib/utils';
import { isSafeUrl } from '@/lib/validation/url';

export interface EditorialSplitRowProps {
  title: string;
  body: string;
  imageUrl: string;
  imageAlt: string;
  imagePosition: 'left' | 'right';
  imagePresentation: 'floating' | 'full-bleed';
  imageBackgroundClass?: string;
  action?: React.ReactNode;
  /** Optional simulated viewport for CMS responsive previews */
  previewViewport?: 'desktop' | 'tablet' | 'mobile';
}

/**
 * Reusable 50/50 architectural split row separated by crisp 1px hairlines.
 * Alternates image/text columns on desktop while stacking cleanly on smaller viewports.
 */
export function EditorialSplitRow({
  title,
  body,
  imageUrl,
  imageAlt,
  imagePosition,
  imagePresentation,
  imageBackgroundClass = 'bg-white',
  action,
  previewViewport,
}: EditorialSplitRowProps) {
  const isStacked = previewViewport ? previewViewport !== 'desktop' : false;
  const isDesktopPreview = previewViewport === 'desktop';
  const validImage = imageUrl && isSafeUrl(imageUrl) && !imageUrl.startsWith('#') ? imageUrl : null;

  const gridClass = previewViewport
    ? isDesktopPreview
      ? 'grid-cols-2'
      : 'grid-cols-1'
    : 'grid-cols-1 lg:grid-cols-2';

  const textOrderClass =
    imagePosition === 'left'
      ? previewViewport
        ? isDesktopPreview
          ? 'order-2'
          : 'order-1'
        : 'order-1 lg:order-2'
      : 'order-1';

  const mediaOrderClass =
    imagePosition === 'left'
      ? previewViewport
        ? isDesktopPreview
          ? 'order-1'
          : 'order-2'
        : 'order-2 lg:order-1'
      : 'order-2';

  const textPaddingClass = previewViewport
    ? isDesktopPreview
      ? imagePosition === 'left'
        ? 'py-16 pl-16 pr-20'
        : 'py-16 pl-20 pr-16'
      : 'px-6 py-10'
    : imagePosition === 'left'
      ? 'px-6 py-12 sm:px-12 lg:py-20 lg:pl-20 lg:pr-24'
      : 'px-6 py-12 sm:px-12 lg:py-20 lg:pl-24 lg:pr-20';

  return (
    <div className="border-t border-[#040A38]/20 bg-white">
      <div className={cn('mx-auto grid max-w-[1440px]', gridClass)}>
        {/* Editorial Text Column */}
        <div
          className={cn(
            'flex flex-col justify-center bg-white',
            textOrderClass,
            textPaddingClass,
          )}
        >
          <div className="max-w-[440px]">
            <h3
              className={cn(
                'font-medium tracking-[-0.025em] text-[#040A38]',
                isStacked ? 'text-4xl leading-[1.1]' : 'text-4xl leading-[1.1] lg:text-[54px]',
              )}
            >
              {title}
            </h3>
            <p className="mt-4 text-[15px] leading-[1.7] text-[#4B5563]">{body}</p>
            {action ? <div className="mt-7">{action}</div> : null}
          </div>
        </div>

        {/* Visual / Illustration Column */}
        <div
          className={cn(
            'relative flex items-center justify-center overflow-hidden',
            mediaOrderClass,
            imageBackgroundClass,
            imagePresentation === 'floating'
              ? isStacked
                ? 'min-h-[260px] px-8 py-8'
                : 'min-h-[300px] px-10 py-10 lg:min-h-[410px]'
              : isStacked
                ? 'h-[260px]'
                : 'h-[300px] sm:h-[360px] lg:h-auto lg:min-h-[420px]',
          )}
        >
          {validImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={validImage}
              alt={imageAlt}
              className={
                imagePresentation === 'floating'
                  ? 'max-h-[300px] w-full max-w-[340px] object-contain lg:max-h-[340px] lg:max-w-[360px]'
                  : 'h-full w-full object-cover'
              }
            />
          ) : null}
        </div>
      </div>
    </div>
  );
}
