import type { Metadata } from 'next';
import localFont from 'next/font/local';
import './globals.css';
import { Toaster } from '@/components/ui/toaster';
import { ThemeProvider } from '@/components/theme-provider';

const sofia = localFont({ src: './fonts/sofia-sans-latin-wght-normal.woff2', weight: '1 1000', variable: '--font-sofia' });
const sofiaExt = localFont({ src: './fonts/sofia-sans-latin-ext-wght-normal.woff2', weight: '1 1000', variable: '--font-sofia-ext', preload: false });
const sofiaNarrow = localFont({ src: './fonts/sofia-sans-semi-condensed-latin-wght-normal.woff2', weight: '1 1000', variable: '--font-sofia-narrow' });

export const metadata: Metadata = {
  title: 'LeapMailr: email that survives a provider outage',
  description: 'Send through your own email providers with one API, automatic failover and a log of every attempt.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${sofia.variable} ${sofiaExt.variable} ${sofiaNarrow.variable} antialiased`}>
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
          {children}
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  );
}
