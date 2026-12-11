import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import './globals.css';

// Plus Jakarta Sans from the npm package, so the build never downloads fonts.
const jakarta = localFont({
  src: '../../node_modules/@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-normal.woff2',
  variable: '--font-jakarta',
  weight: '200 800',
  display: 'swap',
});

export const metadata: Metadata = {
  title: { default: 'SJoy Admin', template: '%s · SJoy Admin' },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: '#150a2b' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={jakarta.variable}>
      <body>{children}</body>
    </html>
  );
}
