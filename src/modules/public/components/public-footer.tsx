import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import type { PublicSiteSettingsDTO } from '@/modules/public/dal';

export interface PublicFooterProps {
  settings: PublicSiteSettingsDTO;
  compact?: boolean;
}

export function PublicFooter({ settings, compact = false }: PublicFooterProps) {
  if (compact) {
    return (
      <footer className="border-t border-zinc-300 bg-zinc-100">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-5 py-6 text-xs lg:px-20">
          <p className="text-zinc-600">
            {settings.footerNote ?? `© ${new Date().getFullYear()} ${settings.schoolName}`}
          </p>
          <Link
            href="/admin/login"
            className="inline-flex items-center gap-1 font-semibold text-zinc-900 hover:text-zinc-600"
          >
            Staff CMS Login
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </footer>
    );
  }

  return (
    <footer className="border-t border-zinc-300 bg-zinc-100">
      <div className="mx-auto flex max-w-[1440px] flex-col gap-9 px-5 pb-9 pt-12 lg:px-20">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr]">
          {/* Brand Column */}
          <div className="space-y-2.5">
            <div className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className="flex h-6 w-6 items-center justify-center rounded bg-zinc-900 text-[10px] font-bold text-white"
              >
                BA
              </span>
              <span className="text-[15px] font-bold text-zinc-900">{settings.schoolName}</span>
            </div>
            <p className="max-w-xs text-[13px] leading-5 text-zinc-600">{settings.tagline}</p>
          </div>

          {/* Programs Column */}
          <div className="space-y-2">
            <h2 className="text-xs font-bold tracking-wide text-zinc-900">PROGRAMS</h2>
            <ul className="space-y-1.5 text-[13px] text-zinc-600">
              <li>
                <Link href="/#programs" className="hover:text-zinc-900">
                  Ages 8–11 Track
                </Link>
              </li>
              <li>
                <Link href="/#programs" className="hover:text-zinc-900">
                  Ages 11–14 Track
                </Link>
              </li>
              <li>
                <Link href="/#programs" className="hover:text-zinc-900">
                  Ages 14–18 Track
                </Link>
              </li>
            </ul>
          </div>

          {/* Campus Column */}
          <div className="space-y-2">
            <h2 className="text-xs font-bold tracking-wide text-zinc-900">CAMPUS</h2>
            <ul className="space-y-1.5 text-[13px] text-zinc-600">
              <li>
                <Link href="/#news" className="hover:text-zinc-900">
                  News &amp; Events
                </Link>
              </li>
              <li>
                <Link href="/#about" className="hover:text-zinc-900">
                  About Our Mission
                </Link>
              </li>
              <li>
                <Link href="/#admissions" className="hover:text-zinc-900">
                  Admissions &amp; Open House
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact Column */}
          <div className="space-y-2">
            <h2 className="text-xs font-bold tracking-wide text-zinc-900">CONTACT</h2>
            <ul className="space-y-1.5 text-[13px] text-zinc-600">
              <li>{settings.contactEmail}</li>
              {settings.contactPhone ? <li>{settings.contactPhone}</li> : null}
              {settings.campusAddress ? <li>{settings.campusAddress}</li> : null}
            </ul>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-300 pt-5 text-xs">
          <p className="text-zinc-600">
            {settings.footerNote ?? `© ${new Date().getFullYear()} ${settings.schoolName}. All rights reserved.`}
          </p>
          <Link
            href="/admin/login"
            className="inline-flex items-center gap-1 font-semibold text-zinc-900 hover:text-zinc-600"
          >
            Staff CMS Login
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </footer>
  );
}
