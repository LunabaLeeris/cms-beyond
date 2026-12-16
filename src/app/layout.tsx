import type { Metadata } from 'next';
import { JetBrains_Mono, Plus_Jakarta_Sans } from 'next/font/google';
import { NetworkOfflineOverlay } from '@/components/shared/network-offline-overlay';
import { PublicDetailTransitionProvider } from '@/modules/public/components/public-detail-transition-provider';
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

export const metadata: Metadata = {
  title: 'Beyond AI University',
  description: 'Preparing kids and young learners to navigate the tech world beyond AI.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${plusJakartaSans.variable} ${jetBrainsMono.variable}`}>
      <body className="min-h-screen bg-[var(--surface-page)] font-sans text-[var(--text-primary)] antialiased">
        <PublicDetailTransitionProvider>{children}</PublicDetailTransitionProvider>
        <NetworkOfflineOverlay />
      </body>
    </html>
  );
}
