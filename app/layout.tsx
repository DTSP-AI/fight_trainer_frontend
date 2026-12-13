import type { Metadata, Viewport } from 'next';
import { Toaster } from '@/components/ui/sonner';
import { ErrorBoundary } from '@/components/common/error-boundary';
import { SwRegister } from '@/components/common/sw-register';
import { rootMetadata } from '@/lib/site-graph/metadata';
import './globals.css';

export const metadata: Metadata = rootMetadata();

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  // Lets the bottom tab bar and header pad into the notch / home-indicator
  // areas via env(safe-area-inset-*) instead of leaving a dead strip.
  viewportFit: 'cover',
  themeColor: '#0f0f0f',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <ErrorBoundary>{children}</ErrorBoundary>
        <Toaster />
        <SwRegister />
      </body>
    </html>
  );
}
