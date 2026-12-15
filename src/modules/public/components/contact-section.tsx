'use client';

import * as React from 'react';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { HeroBackgroundCanvas } from '@/components/shared/hero-background-canvas';
import { cn } from '@/lib/utils';
import { CONTACT_TOPICS, contactInquirySchema, type ContactTopic } from '@/modules/contact/schema';
import { UnderlinedInput, UnderlinedSelect, UnderlinedTextarea } from './underlined-field';

export interface ContactSectionProps {
  heading?: string | null;
  subtitle?: string | null;
  contactEmail: string;
  /** Optional simulated viewport for CMS responsive previews */
  previewViewport?: 'desktop' | 'tablet' | 'mobile';
}

const DEFAULT_HEADING = "Let's Chat!";
const DEFAULT_SUBTITLE =
  'Questions about Spring 2026 cohorts, open houses, or fellowships? Send our campus mentors a message and we will get right back to you.';

function renderStackedHeading(raw: string, isMobilePreview: boolean) {
  const trimmed = raw.trim() || DEFAULT_HEADING;
  const words = trimmed.split(/\s+/);

  // Present two-word headings like "Let's Chat!" stacked cleanly on desktop
  if (words.length === 2 && !isMobilePreview) {
    return (
      <>
        <span className="lg:block">{words[0]} </span>
        <span className="lg:block">{words[1]}</span>
      </>
    );
  }
  return trimmed;
}

export function ContactSection({
  heading,
  subtitle,
  contactEmail,
  previewViewport,
}: ContactSectionProps) {
  const isPreview = Boolean(previewViewport);
  const isMobilePreview = previewViewport === 'mobile';
  const isDesktopPreview = previewViewport === 'desktop';

  const [topic, setTopic] = React.useState<ContactTopic>('Admissions & Cohorts');
  const [email, setEmail] = React.useState('');
  const [fullName, setFullName] = React.useState('');
  const [message, setMessage] = React.useState('');
  const [adultConsent, setAdultConsent] = React.useState(false);

  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>({});
  const [formError, setFormError] = React.useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [submitted, setSubmitted] = React.useState(false);

  const displayHeading = heading?.trim() || DEFAULT_HEADING;
  const displaySubtitle = subtitle?.trim() || DEFAULT_SUBTITLE;

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isPreview) return;

    setFormError(null);
    setFieldErrors({});

    const parsed = contactInquirySchema.safeParse({
      topic,
      email,
      fullName,
      message,
      adultConsent,
    });

    if (!parsed.success) {
      const flat = parsed.error.flatten().fieldErrors;
      const nextErrors: Record<string, string> = {};
      for (const [key, messages] of Object.entries(flat)) {
        if (messages && messages[0]) {
          nextErrors[key] = messages[0];
        }
      }
      setFieldErrors(nextErrors);
      setFormError('Please review the highlighted fields before sending.');
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch('/api/v1/public/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(parsed.data),
      });

      const payload = (await response.json().catch(() => null)) as
        | {
            error?: {
              message?: string;
              details?: Array<{ field: string; message: string }>;
            };
          }
        | null;

      if (!response.ok) {
        const serverFields: Record<string, string> = {};
        if (Array.isArray(payload?.error?.details)) {
          for (const item of payload.error.details) {
            if (item.field && item.message && !serverFields[item.field]) {
              serverFields[item.field] = item.message;
            }
          }
        }
        setFieldErrors(serverFields);
        setFormError(
          payload?.error?.message ?? 'Unable to send your message right now. Please try again.',
        );
        return;
      }

      setSubmitted(true);
      setEmail('');
      setFullName('');
      setMessage('');
      setAdultConsent(false);
    } catch {
      setFormError('Network error while sending your message. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  }

  const containerPaddingClass = previewViewport
    ? isMobilePreview
      ? 'px-6 py-12'
      : 'px-10 py-16'
    : 'px-5 py-16 sm:px-10 lg:px-20 lg:py-24';

  const gridClass = previewViewport
    ? isDesktopPreview
      ? 'grid-cols-[360px_1fr] gap-20'
      : 'grid-cols-1 gap-10'
    : 'grid-cols-1 gap-12 lg:grid-cols-[360px_1fr] lg:gap-24';

  return (
    <section
      id="contact"
      data-section-key="CONTACT"
      className="relative overflow-hidden border-t border-white/15 bg-[#040A38] text-white"
    >
      {/* Galaxy Background Image */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: 'url(/images/metrics-stars-bg.jpg)' }}
      />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[#040A38]/35" />

      {/* Subtle twinkling starfield (honors prefers-reduced-motion) */}
      <HeroBackgroundCanvas effect="STARFIELD" density={36} speed={26} opacity={60} tone="LIGHT" />

      <div className={cn('relative z-10 mx-auto max-w-[1120px]', containerPaddingClass)}>
        <div className={cn('grid items-start', gridClass)}>
          {/* Left Editorial Column */}
          <div className="space-y-6 pt-1">
            <h2
              className={cn(
                'font-medium tracking-[-0.025em] text-white',
                isMobilePreview
                  ? 'text-[44px] leading-[1.08]'
                  : 'text-5xl leading-[1.08] lg:text-[72px] lg:leading-[1.06]',
              )}
            >
              {renderStackedHeading(displayHeading, isMobilePreview)}
            </h2>

            <p className="max-w-[340px] text-sm leading-[1.7] text-[#E2E8F0]">
              {displaySubtitle}
            </p>

            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-[#2ED45A]">
              Parents &amp; Guardians (18+) &bull; {contactEmail}
            </p>
          </div>

          {/* Right Minimal Underlined Form */}
          <div className="w-full max-w-[560px]">
            {submitted ? (
              <div
                role="status"
                className="space-y-4 rounded-2xl border border-[#2ED45A]/40 bg-[#0B1554]/80 p-8 backdrop-blur-sm"
              >
                <div className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#2ED45A]/20 text-[#2ED45A]">
                  <CheckCircle2 className="h-6 w-6" />
                </div>
                <h3 className="text-xl font-bold text-white">Message received!</h3>
                <p className="text-sm leading-relaxed text-[#CBD5E1]">
                  Thank you for reaching out to Beyond AI University. Our campus team will review
                  your note and follow up at your email address soon.
                </p>
                <button
                  type="button"
                  onClick={() => setSubmitted(false)}
                  className="inline-flex items-center gap-2 rounded-full border border-white/25 px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:border-white/50 hover:bg-white/10"
                >
                  Send another message
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-5">
                <UnderlinedSelect
                  id="contact-topic"
                  label="Inquiry Topic"
                  value={topic}
                  options={CONTACT_TOPICS}
                  onChange={(v) => setTopic(v as ContactTopic)}
                  disabled={isSubmitting || isPreview}
                  error={fieldErrors.topic}
                />

                <UnderlinedInput
                  id="contact-email"
                  label="Your e-mail"
                  type="email"
                  value={email}
                  placeholder="Your e-mail"
                  autoComplete="email"
                  onChange={setEmail}
                  disabled={isSubmitting || isPreview}
                  error={fieldErrors.email}
                />

                <UnderlinedInput
                  id="contact-name"
                  label="Parent or guardian full name"
                  value={fullName}
                  placeholder="Parent or guardian full name"
                  autoComplete="name"
                  onChange={setFullName}
                  disabled={isSubmitting || isPreview}
                  error={fieldErrors.fullName}
                />

                <UnderlinedTextarea
                  id="contact-message"
                  label="Your message"
                  value={message}
                  placeholder="Your message"
                  rows={4}
                  onChange={setMessage}
                  disabled={isSubmitting || isPreview}
                  error={fieldErrors.message}
                />

                <div className="pt-1">
                  <label className="flex cursor-pointer items-start gap-3 text-xs leading-relaxed text-[#E2E8F0]">
                    <input
                      id="contact-consent"
                      type="checkbox"
                      checked={adultConsent}
                      disabled={isSubmitting || isPreview}
                      onChange={(e) => setAdultConsent(e.target.checked)}
                      className="mt-0.5 h-4 w-4 shrink-0 rounded border-white/40 bg-white accent-[#2ED45A]"
                    />
                    <span>
                      I confirm I am a parent, guardian, or adult (18+) and accept the youth-safe
                      privacy notice.
                    </span>
                  </label>
                  {fieldErrors.adultConsent ? (
                    <p role="alert" className="mt-1.5 text-xs font-medium text-rose-300">
                      {fieldErrors.adultConsent}
                    </p>
                  ) : null}
                </div>

                {formError ? (
                  <p
                    role="alert"
                    className="rounded-lg border border-rose-400/40 bg-rose-950/50 px-3.5 py-2.5 text-xs font-medium text-rose-200"
                  >
                    {formError}
                  </p>
                ) : null}

                <div
                  className={cn(
                    'flex pt-2',
                    isMobilePreview ? 'justify-stretch' : 'justify-stretch sm:justify-end',
                  )}
                >
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className={cn(
                      'inline-flex h-12 items-center justify-center gap-2.5 rounded-full bg-[#2ED45A] px-7 text-sm font-bold text-[#040A38] transition-colors hover:bg-[#25BA4D] disabled:cursor-not-allowed disabled:opacity-60',
                      isMobilePreview ? 'w-full' : 'w-full sm:w-auto',
                    )}
                  >
                    {isSubmitting ? 'Sending...' : 'Send'}
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
