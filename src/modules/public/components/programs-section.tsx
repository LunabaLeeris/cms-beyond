'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';
import { parseProgramMetadata } from '@/modules/programs/metadata';
import type { PublicProgramDTO } from '@/modules/public/dal';
import { ProgramCard } from './program-card';

export interface ProgramsSectionProps {
  heading: string;
  subtitle: string;
  programs: PublicProgramDTO[];
}

const FILTER_OPTIONS = ['All Tracks', 'Ages 8-11', 'Ages 11-14', 'Ages 14-18'] as const;

export function ProgramsSection({ heading, subtitle, programs }: ProgramsSectionProps) {
  const [selectedAge, setSelectedAge] = React.useState<string>('All Tracks');

  const filteredPrograms = React.useMemo(() => {
    if (selectedAge === 'All Tracks') return programs;
    return programs.filter((p) => p.ageGroup === selectedAge);
  }, [programs, selectedAge]);

  const trustSummary = React.useMemo(() => {
    const ratings = programs
      .map((p) => parseProgramMetadata(p.metadata).rating)
      .filter((r): r is number => typeof r === 'number' && !Number.isNaN(r));

    if (ratings.length === 0) return null;
    const avg = ratings.reduce((sum, v) => sum + v, 0) / ratings.length;
    return `★ ${avg.toFixed(1)} / 5 Parent Satisfaction • ${programs.length} Active Tracks`;
  }, [programs]);

  return (
    <section
      id="programs"
      data-section-key="PROGRAMS"
      className="border-b border-[#E2E8F0] bg-[#F4F6FA] py-16 lg:py-20"
    >
      <div className="mx-auto flex max-w-[1440px] flex-col gap-9 px-5 lg:px-20">
        {/* Header + Trust Signal + Age-Group Filter Pills */}
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl space-y-2.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="font-mono text-[11px] font-bold uppercase tracking-[0.08em] text-[#14532D]">
                Academic Pathways
              </span>
              {trustSummary ? (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E2E8F0] bg-white px-3 py-1 text-[11px] font-semibold text-[#040A38]">
                  <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[#2ED45A]" />
                  {trustSummary}
                </span>
              ) : null}
            </div>
            <h2 className="text-3xl font-bold tracking-[-0.025em] text-[#040A38] sm:text-[36px] sm:leading-[1.15]">
              {heading}
            </h2>
            <p className="text-[15px] leading-6 text-[#4B5563] sm:text-base">{subtitle}</p>
          </div>

          <div
            role="group"
            aria-label="Filter programs by age group"
            className="flex flex-wrap gap-2 pb-0.5"
          >
            {FILTER_OPTIONS.map((option) => {
              const isActive = selectedAge === option;
              return (
                <button
                  key={option}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => setSelectedAge(option)}
                  className={cn(
                    'rounded-full px-4 py-2 text-xs font-semibold transition-colors',
                    isActive
                      ? 'bg-[#040A38] text-white'
                      : 'border border-[#E2E8F0] bg-white text-[#040A38] hover:border-[#CBD5E1] hover:bg-slate-50',
                  )}
                >
                  {option}
                </button>
              );
            })}
          </div>
        </div>

        {filteredPrograms.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#CBD5E1] bg-white p-10 text-center text-sm text-[#4B5563]">
            No published programs match the selected age group yet.
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2">
            {filteredPrograms.map((program) => (
              <ProgramCard key={program.id} program={program} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
