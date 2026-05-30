import type { Metadata } from 'next';
import { Inter, JetBrains_Mono } from 'next/font/google';
import './globals.css';
import { Sidebar } from '@/components/layout/Sidebar';
import { Navbar } from '@/components/layout/Navbar';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-jetbrains',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'GrowMore Alpha | NSE Stock Analytics',
  description:
    'Institutional-grade NSE stock analytics platform. AI-powered stock screening, technical analysis, swing trading signals, and market insights.',
  keywords: [
    'NSE',
    'stock scanner',
    'technical analysis',
    'swing trading',
    'India stock market',
  ],
  authors: [{ name: 'GrowMore Alpha' }],
  themeColor: '#09090b',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body
        className={`${inter.variable} ${jetbrainsMono.variable} font-sans bg-background text-foreground antialiased`}
      >
        <div className="flex h-screen overflow-hidden">
          {/* Sidebar */}
          <Sidebar />

          {/* Main content */}
          <div className="flex flex-col flex-1 overflow-hidden">
            <Navbar />
            <main className="flex-1 overflow-y-auto bg-background">
              <div className="min-h-full">{children}</div>
            </main>
          </div>
        </div>
      </body>
    </html>
  );
}
