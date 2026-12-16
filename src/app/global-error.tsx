'use client';

import * as React from 'react';
import { JetBrains_Mono, Plus_Jakarta_Sans } from 'next/font/google';
import { RotateCw } from 'lucide-react';
import './globals.css';

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sans',
  display: 'swap',
});

const jetBrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '700'],
  variable: '--font-mono',
  display: 'swap',
});

interface GlobalErrorPageProps {
  error: Error & { digest?: string };
  reset: () => void;
}

/**
 * Catastrophic root-layout fallback. Renders its own <html>/<body> shell without
 * depending on RootLayout providers or navigation contexts.
 */
export default function GlobalErrorPage({ error, reset }: GlobalErrorPageProps) {
  const referenceId = error?.digest ?? null;

  return (
    <html lang="en" className={`${plusJakartaSans.variable} ${jetBrainsMono.variable}`}>
      <body className="min-h-screen bg-[#F4F6FA] font-sans text-[#040A38] antialiased">
        <div className="flex min-h-screen flex-col items-center justify-center px-5 py-12">
          <section
            aria-labelledby="global-error-heading"
            className="w-full max-w-[920px] overflow-hidden rounded-[24px] border border-[#E2E8F0] bg-white shadow-[0_24px_56px_-12px_rgba(4,10,56,0.12)] md:grid md:min-h-[480px] md:grid-cols-[386px_1fr]"
          >
            <div className="flex flex-col items-center justify-between bg-[#040A38] px-8 py-9 text-center text-white">
              <span className="inline-flex items-center rounded-full border border-white/15 bg-white/5 px-3.5 py-1 font-mono text-[11px] font-medium tracking-[0.14em] text-white/90">
                STATUS 500
              </span>

              <div className="my-8 flex flex-col items-center gap-5 md:my-0">
                <svg
                  width="112"
                  height="112"
                  viewBox="0 0 112 112"
                  fill="none"
                  aria-hidden="true"
                  className="h-28 w-28"
                >
                  <circle
                    cx="56"
                    cy="56"
                    r="42"
                    stroke="#1E2B6B"
                    strokeWidth="1.5"
                    strokeDasharray="3 5"
                  />
                  <rect
                    x="33"
                    y="33"
                    width="46"
                    height="46"
                    rx="12"
                    fill="#0B1554"
                    stroke="#FFFFFF"
                    strokeWidth="2.5"
                  />
                  <path
                    d="M46 25V33M56 25V33M66 25V33M46 79V87M56 79V87M66 79V87M25 46H33M25 56H33M25 66H33M79 46H87M79 56H87M79 66H87"
                    stroke="#64748B"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                  />
                  <path d="M56 44V58" stroke="#F87171" strokeWidth="3.8" strokeLinecap="round" />
                  <circle cx="56" cy="67" r="2.5" fill="#F87171" />
                </svg>
                <p className="font-mono text-5xl font-bold tracking-[-0.04em] text-white">500</p>
              </div>

              <p className="font-mono text-[10px] font-medium tracking-[0.16em] text-white/55">
                ROOT ERROR BOUNDARY
              </p>
            </div>

            <div className="flex flex-col justify-center px-7 py-9 sm:px-12 sm:py-12">
              <div className="flex flex-col items-start">
                <span className="inline-flex items-center rounded-full border border-[#FECACA] bg-[#FEE2E2] px-3 py-1 font-mono text-[10px] font-bold tracking-[0.1em] text-[#991B1B]">
                  ERROR 500 · INTERNAL ERROR
                </span>

                <h1
                  id="global-error-heading"
                  className="mt-5 text-[28px] font-bold leading-[1.2] tracking-[-0.03em] text-[#040A38] sm:text-[32px]"
                >
                  Something went wrong on our end.
                </h1>

                <p className="mt-3 text-[15px] leading-relaxed text-[#4B5563]">
                  An unexpected error interrupted Beyond AI University. Our team has been notified
                  automatically and no personal data was exposed.
                </p>

                <div className="mt-7 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => reset()}
                    className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#2ED45A] px-6 text-sm font-bold text-[#040A38] transition-colors hover:bg-[#25BA4D]"
                  >
                    Reload Page
                    <RotateCw className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      window.location.href = '/';
                    }}
                    className="inline-flex h-11 items-center justify-center rounded-full border border-[#CBD5E1] bg-white px-6 text-sm font-semibold text-[#040A38] transition-colors hover:border-[#040A38] hover:bg-[#F4F6FA]"
                  >
                    Return to Home
                  </button>
                </div>

                <div className="mt-8 w-full border-t border-[#E2E8F0] pt-4">
                  <p className="font-mono text-xs text-[#64748B]">
                    {referenceId
                      ? `Reference ID: ${referenceId} · Logged safely on server`
                      : 'Logged safely on server · Try reloading to recover'}
                  </p>
                </div>
              </div>
            </div>
          </section>
        </div>
      </body>
    </html>
  );
}
