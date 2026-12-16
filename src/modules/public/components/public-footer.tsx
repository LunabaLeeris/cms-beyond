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
      <footer className="bg-[#040A38] text-slate-300">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-5 py-6 text-xs lg:px-20">
          <p className="text-slate-400">
            {settings.footerNote ?? `© ${new Date().getFullYear()} ${settings.schoolName}`}
          </p>
          <Link
            href="/admin"
            prefetch={false}
            className="inline-flex items-center gap-1 font-semibold text-[#2ED45A] transition-colors hover:text-[#6EE7B7]"
          >
            Staff CMS Login
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </footer>
    );
  }

  return (
    <footer className="bg-[#040A38] text-slate-300">
      <div className="mx-auto flex max-w-[1440px] flex-col gap-10 px-5 pb-10 pt-14 lg:px-20">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr]">
          {/* Brand Column */}
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <span
                aria-hidden="true"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-[#2ED45A] font-mono text-[11px] font-bold text-[#040A38]"
              >
                BA
              </span>
              <span className="text-base font-bold tracking-tight text-white">
                {settings.schoolName}
              </span>
            </div>
            <p className="max-w-xs text-[13px] leading-6 text-slate-400">{settings.tagline}</p>
          </div>

          {/* Programs Column */}
          <div className="space-y-2.5">
            <h2 className="font-mono text-[11px] font-bold uppercase tracking-[0.08em] text-[#2ED45A]">
              Programs
            </h2>
            <ul className="space-y-2 text-[13px] text-slate-300">
              <li>
                <Link href="/#programs" className="transition-colors hover:text-white">
                  Ages 8–11 Track
                </Link>
              </li>
              <li>
                <Link href="/#programs" className="transition-colors hover:text-white">
                  Ages 11–14 Track
                </Link>
              </li>
              <li>
                <Link href="/#programs" className="transition-colors hover:text-white">
                  Ages 14–18 Track
                </Link>
              </li>
            </ul>
          </div>

          {/* Campus Column */}
          <div className="space-y-2.5">
            <h2 className="font-mono text-[11px] font-bold uppercase tracking-[0.08em] text-[#2ED45A]">
              Campus
            </h2>
            <ul className="space-y-2 text-[13px] text-slate-300">
              <li>
                <Link href="/#news" className="transition-colors hover:text-white">
                  News &amp; Events
                </Link>
              </li>
              <li>
                <Link href="/#about" className="transition-colors hover:text-white">
                  Why Us
                </Link>
              </li>
              <li>
                <Link href="/#faq" className="transition-colors hover:text-white">
                  FAQ
                </Link>
              </li>
              <li>
                <Link href="/#contact" className="transition-colors hover:text-white">
                  Let&apos;s Chat
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact Column */}
          <div className="space-y-2.5">
            <h2 className="font-mono text-[11px] font-bold uppercase tracking-[0.08em] text-[#2ED45A]">
              Contact
            </h2>
            <ul className="space-y-2 text-[13px] text-slate-300">
              <li>{settings.contactEmail}</li>
              {settings.contactPhone ? <li>{settings.contactPhone}</li> : null}
              {settings.campusAddress ? <li>{settings.campusAddress}</li> : null}
            </ul>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-6 text-xs">
          <p className="text-slate-400">
            {settings.footerNote ??
              `© ${new Date().getFullYear()} ${settings.schoolName}. All rights reserved.`}
          </p>
          <Link
            href="/admin"
            prefetch={false}
            className="inline-flex items-center gap-1.5 font-semibold text-[#2ED45A] transition-colors hover:text-[#6EE7B7]"
          >
            Staff CMS Login
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </footer>
  );
}
