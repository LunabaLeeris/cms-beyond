'use client';

import * as React from 'react';
import { TrendingUp } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { DailyAnalyticsPointDTO } from '@/modules/analytics/dal';

export interface DailyTrafficChartProps {
  series: DailyAnalyticsPointDTO[];
  showTrendLine: boolean;
}

/**
 * Computes a clean, human-friendly rounded ceiling for Y-axis ticks (4 intervals).
 */
export function computeNiceAxisMax(rawMax: number): number {
  if (rawMax <= 4) return 4;
  if (rawMax <= 8) return 8;
  if (rawMax <= 12) return 12;
  if (rawMax <= 20) return 20;
  if (rawMax <= 40) return Math.ceil(rawMax / 8) * 8;
  const magnitude = Math.pow(10, Math.floor(Math.log10(rawMax)));
  const step = magnitude / 2;
  return Math.ceil(rawMax / step) * step;
}

/**
 * Generates a smooth cubic Bezier SVG path through normalized points (x: 0..1000, y: 0..100).
 */
function buildSmoothPath(points: Array<{ x: number; y: number }>): string {
  if (points.length === 0) return '';
  if (points.length === 1) {
    const p = points[0]!;
    return `M ${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
  }

  let d = `M ${points[0]!.x.toFixed(1)} ${points[0]!.y.toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)]!;
    const p1 = points[i]!;
    const p2 = points[i + 1]!;
    const p3 = points[Math.min(points.length - 1, i + 2)]!;

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = Math.max(0, Math.min(100, p1.y + (p2.y - p0.y) / 6));
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = Math.max(0, Math.min(100, p2.y - (p3.y - p1.y) / 6));

    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

export function DailyTrafficLegend({
  showTrendLine,
  onToggleTrendLine,
}: {
  showTrendLine: boolean;
  onToggleTrendLine: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold text-[#4B5563]">
      <span className="inline-flex items-center gap-1.5">
        <span aria-hidden="true" className="h-2.5 w-2.5 rounded-xs bg-[#040A38]" />
        Site Visits
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span aria-hidden="true" className="h-2.5 w-2.5 rounded-xs bg-[#2ED45A]" />
        Content Clicks
      </span>
      <button
        type="button"
        aria-pressed={showTrendLine}
        onClick={onToggleTrendLine}
        className={cn(
          'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors',
          showTrendLine
            ? 'border-[#040A38] bg-[#040A38] text-white'
            : 'border-[#CBD5E1] bg-white text-[#4B5563] hover:border-[#040A38] hover:text-[#040A38]',
        )}
      >
        <TrendingUp className="h-3 w-3" />
        Trend Line
      </button>
    </div>
  );
}

export function DailyTrafficChart({ series, showTrendLine }: DailyTrafficChartProps) {
  const [hoveredIdx, setHoveredIdx] = React.useState<number | null>(null);

  const rawMax = Math.max(1, ...series.map((d) => Math.max(d.visits, d.clicks)));
  const axisMax = computeNiceAxisMax(rawMax);
  const yTicks = [
    axisMax,
    Math.round(axisMax * 0.75),
    Math.round(axisMax * 0.5),
    Math.round(axisMax * 0.25),
    0,
  ];

  const count = Math.max(1, series.length);
  const visitPoints = series.map((point, idx) => ({
    x: ((idx + 0.5) / count) * 1000,
    y: 100 - (point.visits / axisMax) * 100,
  }));
  const clickPoints = series.map((point, idx) => ({
    x: ((idx + 0.5) / count) * 1000,
    y: 100 - (point.clicks / axisMax) * 100,
  }));

  const visitLinePath = buildSmoothPath(visitPoints);
  const clickLinePath = buildSmoothPath(clickPoints);
  const visitAreaPath =
    visitPoints.length > 1
      ? `${visitLinePath} L ${visitPoints[visitPoints.length - 1]!.x.toFixed(1)} 100 L ${visitPoints[0]!.x.toFixed(1)} 100 Z`
      : '';

  const gradientId = React.useId();

  return (
    <div className="flex min-h-[248px] flex-1 flex-col justify-end rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 pb-3 pt-6 sm:px-4">
      <div className="flex min-w-0 flex-1 items-stretch gap-2.5 overflow-x-auto">
        {/* Y-Axis Scale Numbers */}
        <div
          aria-hidden="true"
          className="flex h-[176px] w-8 shrink-0 flex-col justify-between pb-0.5 text-right font-mono text-[10px] font-medium text-[#64748B]"
        >
          {yTicks.map((tick, idx) => (
            <span key={`${tick}-${idx}`} className="leading-none">
              {tick}
            </span>
          ))}
        </div>

        {/* Plot Area + X-Axis Labels */}
        <div className="flex min-w-[440px] flex-1 flex-col">
          {/* Interactive Bar + Background Trend Plot */}
          <div className="relative h-[176px] w-full">
            {/* Horizontal Dashed Gridlines */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 flex flex-col justify-between"
            >
              {yTicks.map((tick, idx) => (
                <div
                  key={`grid-${tick}-${idx}`}
                  className={cn(
                    'w-full border-t',
                    idx === yTicks.length - 1
                      ? 'border-[#CBD5E1]'
                      : 'border-dashed border-[#E2E8F0]',
                  )}
                />
              ))}
            </div>

            {/* Optional Background Trend Line + Soft Area Fill */}
            {showTrendLine && series.length > 1 ? (
              <svg
                aria-hidden="true"
                data-trend-line="true"
                viewBox="0 0 1000 100"
                preserveAspectRatio="none"
                className="pointer-events-none absolute inset-0 z-0 h-full w-full overflow-visible"
              >
                <defs>
                  <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.22" />
                    <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.01" />
                  </linearGradient>
                </defs>

                {visitAreaPath ? (
                  <path d={visitAreaPath} fill={`url(#${gradientId})`} />
                ) : null}

                <path
                  d={visitLinePath}
                  fill="none"
                  stroke="#0284C7"
                  strokeWidth="2"
                  strokeLinecap="round"
                  vectorEffect="non-scaling-stroke"
                  opacity="0.6"
                />

                <path
                  d={clickLinePath}
                  fill="none"
                  stroke="#16A34A"
                  strokeWidth="1.5"
                  strokeDasharray="4 4"
                  strokeLinecap="round"
                  vectorEffect="non-scaling-stroke"
                  opacity="0.5"
                />
              </svg>
            ) : null}

            {/* Foreground Bars + Numeric Readouts + Hover Tooltips */}
            <div className="relative z-10 flex h-full items-end">
              {series.map((point, idx) => {
                const visitPct =
                  point.visits > 0 ? Math.max(3, (point.visits / axisMax) * 100) : 0;
                const clickPct =
                  point.clicks > 0 ? Math.max(3, (point.clicks / axisMax) * 100) : 0;
                const isHovered = hoveredIdx === idx;
                const ctrPct =
                  point.visits > 0 ? Math.round((point.clicks / point.visits) * 100) : 0;

                // Keep tooltip inside chart bounds near left/right edges
                const tooltipAlign =
                  idx <= 1
                    ? 'left-0 translate-x-0'
                    : idx >= series.length - 2
                      ? 'right-0 translate-x-0'
                      : 'left-1/2 -translate-x-1/2';

                return (
                  <div
                    key={point.dateKey}
                    tabIndex={0}
                    role="img"
                    aria-label={`${point.label}: ${point.visits} visits, ${point.clicks} clicks`}
                    onMouseEnter={() => setHoveredIdx(idx)}
                    onMouseLeave={() => setHoveredIdx((prev) => (prev === idx ? null : prev))}
                    onFocus={() => setHoveredIdx(idx)}
                    onBlur={() => setHoveredIdx((prev) => (prev === idx ? null : prev))}
                    className={cn(
                      'group relative flex h-full flex-1 flex-col items-center justify-end rounded-t-md px-0.5 transition-colors focus:outline-none',
                      isHovered && 'bg-[#040A38]/[0.04]',
                    )}
                  >
                    {/* Hover Tooltip */}
                    {isHovered ? (
                      <div
                        className={cn(
                          'pointer-events-none absolute -top-2 z-30 w-36 -translate-y-full rounded-xl border border-[#040A38] bg-[#040A38] px-3 py-2 text-[11px] text-white shadow-lg',
                          tooltipAlign,
                        )}
                      >
                        <div className="mb-1 border-b border-white/15 pb-1 font-mono text-[10px] font-bold uppercase tracking-[0.06em] text-slate-300">
                          {point.label}
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-slate-300">Visits</span>
                          <span className="font-mono font-bold text-white">{point.visits}</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-slate-300">Clicks</span>
                          <span className="font-mono font-bold text-white">{point.clicks}</span>
                        </div>
                        <div className="mt-0.5 flex items-center justify-between border-t border-white/10 pt-0.5 text-[10px] text-slate-300">
                          <span>CTR</span>
                          <span className="font-mono font-semibold text-white">{ctrPct}%</span>
                        </div>
                      </div>
                    ) : null}

                    {/* Paired Bars with Crisp Top Value Label */}
                    <div className="flex h-full w-full items-end justify-center gap-1">
                      <div className="flex h-full flex-col items-center justify-end">
                        {point.visits > 0 ? (
                          <span className="mb-0.5 font-mono text-[9px] font-semibold leading-none text-[#040A38]">
                            {point.visits}
                          </span>
                        ) : null}
                        <div
                          className={cn(
                            'w-2.5 rounded-t-xs transition-all sm:w-3',
                            point.visits > 0
                              ? isHovered
                                ? 'bg-[#0B1554]'
                                : 'bg-[#040A38]'
                              : 'h-[3px] bg-slate-200',
                          )}
                          style={point.visits > 0 ? { height: `${visitPct}%` } : undefined}
                        />
                      </div>

                      <div className="flex h-full flex-col items-center justify-end">
                        {point.clicks > 0 ? (
                          <span className="mb-0.5 font-mono text-[9px] font-semibold leading-none text-[#14532D]">
                            {point.clicks}
                          </span>
                        ) : null}
                        <div
                          className={cn(
                            'w-2 rounded-t-xs transition-all sm:w-2.5',
                            point.clicks > 0
                              ? isHovered
                                ? 'bg-[#25BA4D]'
                                : 'bg-[#2ED45A]'
                              : 'h-[3px] bg-slate-200/80',
                          )}
                          style={point.clicks > 0 ? { height: `${clickPct}%` } : undefined}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* X-Axis Date Labels */}
          <div className="mt-2 flex items-center">
            {series.map((point) => (
              <span
                key={`x-${point.dateKey}`}
                className="flex-1 truncate text-center font-mono text-[9px] font-medium text-[#64748B]"
              >
                {point.label}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
