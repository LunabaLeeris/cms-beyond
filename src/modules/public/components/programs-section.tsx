'use client';

import * as React from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { SafeImage } from '@/components/shared/safe-image';
import { Badge } from '@/components/ui/badge';
import type { PublicProgramDTO } from '@/modules/public/dal';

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

  return (
    <section
      id="programs"
      data-section-key="PROGRAMS"
      className="bg-white py-14 lg:py-16"
    >
      <div className="mx-auto flex max-w-[1440px] flex-col gap-7 px-5 lg:px-20">
        <div className="space-y-2">
          <Badge variant="secondary">Academic Pathways</Badge>
          <h2 className="text-2xl font-bold tracking-tight text-zinc-900 sm:text-[32px] sm:leading-10">
            {heading}
          </h2>
          <p className="max-w-3xl text-base text-zinc-600">{subtitle}</p>
        </div>

        {/* Age-Group Filter Chips */}
        <div
          role="group"
          aria-label="Filter programs by age group"
          className="flex flex-wrap gap-2 overflow-x-auto pb-1"
        >
          {FILTER_OPTIONS.map((option) => {
            const isActive = selectedAge === option;
            return (
              <button
                key={option}
                type="button"
                aria-pressed={isActive}
                onClick={() => setSelectedAge(option)}
                className={
                  isActive
                    ? 'rounded-full bg-zinc-900 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors'
                    : 'rounded-full border border-zinc-300 bg-zinc-100 px-3.5 py-1.5 text-xs font-semibold text-zinc-900 transition-colors hover:bg-zinc-200'
                }
              >
                {option}
              </button>
            );
          })}
        </div>

        {filteredPrograms.length === 0 ? (
          <div className="rounded-xl border border-dashed border-zinc-300 bg-zinc-50 p-10 text-center text-sm text-zinc-600">
            No published programs match the selected age group yet.
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2">
            {filteredPrograms.map((program) => (
              <article
                key={program.id}
                className="flex flex-col gap-3.5 rounded-xl border border-zinc-300 bg-white p-5"
              >
                <SafeImage
                  src={program.imageUrl}
                  alt={program.imageAlt ?? program.title}
                  placeholderLabel="Program Photo"
                  className="h-[200px] w-full"
                />

                <div className="flex items-center justify-between gap-2">
                  <Badge variant="secondary">{program.ageGroup}</Badge>
                  {program.duration ? (
                    <span className="text-xs font-medium text-zinc-500">{program.duration}</span>
                  ) : null}
                </div>

                <h3 className="text-xl font-bold leading-7 text-zinc-900">{program.title}</h3>
                <p className="flex-1 text-sm leading-5 text-zinc-600">{program.summary}</p>

                <div className="border-t border-zinc-200 pt-3">
                  <Link
                    href={`/programs/${program.slug}`}
                    data-analytics-click="true"
                    data-analytics-type="PROGRAM"
                    data-analytics-slug={program.slug}
                    data-analytics-path={`/programs/${program.slug}`}
                    className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-zinc-900 hover:text-zinc-600"
                  >
                    View Program
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
