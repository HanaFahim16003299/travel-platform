import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import './globals.css';
import { Footer } from '@/components/layout/Footer';
import { ToastProvider } from '@/components/ui/Toast';
// Changed by Habiba Karim (F3): the session now wraps the app, and the header reads it.
import { AuthProvider } from '@/components/auth/AuthProvider';
import { SessionHeader } from '@/components/auth/SessionHeader';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  // Pages that set their own title become "<page title> | Travel Platform".
  title: { default: 'Travel Platform', template: '%s | Travel Platform' },
  description: 'Search hotels and flights, read travel stories and plan your itineraries in one place.',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <ToastProvider>
          {/* AuthProvider sits inside ToastProvider because it shows a toast when a session expires. */}
          <AuthProvider>
            <SessionHeader />
            {/* flex-1 pushes the footer to the bottom on short pages. */}
            <main className="flex-1">{children}</main>
            <Footer />
          </AuthProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
