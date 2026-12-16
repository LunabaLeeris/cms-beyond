import * as React from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import type { DashboardAuditItemDTO } from '@/modules/admin/dal';

/* -------------------------------------------------------------------------- */
/* CmsStatCard — Reusable Space & Signal KPI Card                             */
/* -------------------------------------------------------------------------- */

export interface CmsStatCardProps {
  label: string;
  value: React.ReactNode;
  subtitle?: React.ReactNode;
  variant?: 'default' | 'featured';
  subtitleTone?: 'default' | 'positive';
  className?: string;
}

export function CmsStatCard({
  label,
  value,
  subtitle,
  variant = 'default',
  subtitleTone = 'default',
  className,
}: CmsStatCardProps) {
  const isFeatured = variant === 'featured';

  return (
    <div
      className={cn(
        'flex flex-col gap-1.5 rounded-2xl border px-5 py-4 transition-colors',
        isFeatured
          ? 'border-[#040A38] bg-[#040A38] text-white'
          : 'border-[#E2E8F0] bg-white text-[#040A38]',
        className,
      )}
    >
      <span
        className={cn(
          'font-mono text-[10px] font-bold uppercase tracking-[0.1em]',
          isFeatured ? 'text-[#2ED45A]' : 'text-[#4B5563]',
        )}
      >
        {label}
      </span>
      <span
        className={cn(
          'text-[28px] font-bold leading-9 tracking-[-0.02em]',
          isFeatured ? 'text-white' : 'text-[#040A38]',
        )}
      >
        {value}
      </span>
      {subtitle ? (
        <span
          className={cn(
            'text-xs font-medium',
            isFeatured
              ? 'text-slate-300'
              : subtitleTone === 'positive'
                ? 'text-[#14532D]'
                : 'text-[#4B5563]',
          )}
        >
          {subtitle}
        </span>
      ) : null}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* CmsPanelCard — Reusable White Architectural Surface                        */
/* -------------------------------------------------------------------------- */

export interface CmsPanelCardProps {
  title?: string;
  subtitle?: string;
  action?: React.ReactNode;
  ariaLabel?: string;
  className?: string;
  headerClassName?: string;
  bodyClassName?: string;
  children: React.ReactNode;
}

export function CmsPanelCard({
  title,
  subtitle,
  action,
  ariaLabel,
  className,
  headerClassName,
  bodyClassName,
  children,
}: CmsPanelCardProps) {
  return (
    <section
      aria-label={ariaLabel ?? title}
      className={cn(
        'flex flex-col overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white',
        className,
      )}
    >
      {title || action ? (
        <div
          className={cn(
            'flex flex-wrap items-center justify-between gap-3 px-5 pt-5',
            headerClassName,
          )}
        >
          <div>
            {title ? (
              <h2 className="text-[15px] font-bold tracking-tight text-[#040A38]">{title}</h2>
            ) : null}
            {subtitle ? <p className="mt-0.5 text-xs text-[#4B5563]">{subtitle}</p> : null}
          </div>
          {action ? <div className="flex items-center gap-2">{action}</div> : null}
        </div>
      ) : null}

      <div className={cn('p-5', bodyClassName)}>{children}</div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* CmsSegmentedControl — Reusable Pill Filter / Range Switcher                */
/* -------------------------------------------------------------------------- */

export interface CmsSegmentOption<T extends string> {
  id: T;
  label: string;
}

export interface CmsSegmentedControlProps<T extends string> {
  ariaLabel: string;
  value: T;
  options: readonly CmsSegmentOption<T>[];
  onChange: (next: T) => void;
  size?: 'sm' | 'md';
}

export function CmsSegmentedControl<T extends string>({
  ariaLabel,
  value,
  options,
  onChange,
  size = 'md',
}: CmsSegmentedControlProps<T>) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className="inline-flex items-center gap-1 rounded-full border border-[#E2E8F0] bg-[#F4F6FA] p-1"
    >
      {options.map((opt) => {
        const active = value === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(opt.id)}
            className={cn(
              'rounded-full font-semibold transition-colors',
              size === 'sm' ? 'px-3 py-1 text-[11px]' : 'px-3.5 py-1.5 text-xs',
              active
                ? 'bg-[#040A38] text-white'
                : 'text-[#4B5563] hover:bg-white/80 hover:text-[#040A38]',
            )}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* CmsSwitch — Reusable Accessible Signal Green Toggle                        */
/* -------------------------------------------------------------------------- */

export interface CmsSwitchProps {
  checked: boolean;
  ariaLabel: string;
  disabled?: boolean;
  onToggle: () => void;
}

export function CmsSwitch({ checked, ariaLabel, disabled = false, onToggle }: CmsSwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      disabled={disabled}
      onClick={onToggle}
      className={cn(
        'inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full p-0.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#040A38] focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-50',
        checked ? 'justify-end bg-[#2ED45A]' : 'justify-start bg-[#CBD5E1]',
      )}
    >
      <span className="h-4 w-4 rounded-full bg-white shadow-xs" />
    </button>
  );
}

/* -------------------------------------------------------------------------- */
/* RecentAuditPanel — Reusable Security & Content Audit Activity Card         */
/* -------------------------------------------------------------------------- */

function formatAuditTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

function getAuditBadgeVariant(action: string): 'danger' | 'success' | 'secondary' | 'outline' {
  if (action.includes('FAILED') || action.includes('RATE_LIMITED') || action.includes('DELETED')) {
    return 'danger';
  }
  if (action.includes('PUBLISHED') || action.includes('CREATED') || action.includes('SETTINGS')) {
    return 'success';
  }
  if (action.includes('UPLOADED') || action.includes('SECTIONS')) {
    return 'secondary';
  }
  return 'outline';
}

export interface RecentAuditPanelProps {
  entries: DashboardAuditItemDTO[];
  isAdmin: boolean;
  maxItems?: number;
}

export function RecentAuditPanel({ entries, isAdmin, maxItems = 4 }: RecentAuditPanelProps) {
  const visibleEntries = entries.slice(0, maxItems);

  return (
    <CmsPanelCard
      title="Recent Audit Activity"
      ariaLabel="Recent Activity"
      action={
        isAdmin ? (
          <Link
            href="/admin/audit"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#14532D] transition-colors hover:text-[#040A38]"
          >
            View All
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        ) : undefined
      }
      bodyClassName="pt-3"
    >
      {visibleEntries.length === 0 ? (
        <p className="py-8 text-center text-sm text-[#4B5563]">No activity recorded yet.</p>
      ) : (
        <ul className="divide-y divide-[#F1F5F9]">
          {visibleEntries.map((entry) => {
            const actorLabel = [
              entry.actorEmail ?? 'System',
              entry.actorRole ? `(${entry.actorRole})` : null,
            ]
              .filter(Boolean)
              .join(' ');

            return (
              <li key={entry.id} className="flex flex-col gap-1 py-2.5 first:pt-1 last:pb-0">
                <div className="flex items-center gap-2">
                  <Badge
                    variant={getAuditBadgeVariant(entry.action)}
                    className="font-mono text-[10px] uppercase tracking-[0.04em]"
                  >
                    {entry.action}
                  </Badge>
                </div>
                <p className="text-[13px] font-medium leading-snug text-[#040A38]">
                  {entry.summary}
                </p>
                <p className="text-[11px] text-[#64748B]">
                  {actorLabel} &bull; {formatAuditTime(entry.createdAt)}
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </CmsPanelCard>
  );
}
