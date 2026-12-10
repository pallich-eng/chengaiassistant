import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
import { DemoStoreProvider } from '@/components/demo-store'
import { PreferencesProvider } from '@/components/preferences'
import { SourceViewerProvider } from '@/components/source-viewer'
import { AppShell } from '@/components/app-shell'
import { AuthProvider } from '@/components/auth/auth-provider'
import { AuthGate } from '@/components/auth/auth-gate'
import { Toaster } from '@/components/ui/sonner'
import './globals.css'

const geist = Geist({ subsets: ['latin'], variable: '--font-geist' })

const geistMono = Geist_Mono({ subsets: ['latin'], variable: '--font-geist-mono' })

const SITE_URL = 'https://chengaiassistant.vercel.app'
const SITE_NAME = 'Chief Engineers Assistant'
const SITE_DESCRIPTION =
  'AI assistant for marine Chief Engineers: vessel issues, updates and decisions in one place, each linked to its source email or report.'

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: SITE_NAME,
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  alternates: { canonical: '/' },
  openGraph: {
    type: 'website',
    url: SITE_URL,
    siteName: SITE_NAME,
    title: SITE_NAME,
    description: SITE_DESCRIPTION,
    locale: 'en_US',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        type: 'image/png',
        alt: 'Chief Engineers Assistant: a ship icon on a dark navy sea background',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: SITE_NAME,
    description: SITE_DESCRIPTION,
    images: ['/og-image.png'],
  },
  generator: 'v0.app',
  icons: {
    icon: [
      { url: '/icon-light-32x32.png', media: '(prefers-color-scheme: light)' },
      { url: '/icon-dark-32x32.png', media: '(prefers-color-scheme: dark)' },
      { url: '/icon.svg', type: 'image/svg+xml' },
    ],
    apple: '/apple-icon.png',
  },
}

export const viewport: Viewport = { colorScheme: 'light dark', themeColor: '#1c2a4a' }

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${geist.variable} ${geistMono.variable}`}>
      <body className="antialiased">
        <PreferencesProvider>
          <AuthProvider>
            <AuthGate>
              <DemoStoreProvider>
                <SourceViewerProvider>
                  <AppShell>{children}</AppShell>
                </SourceViewerProvider>
              </DemoStoreProvider>
            </AuthGate>
          </AuthProvider>
          <Toaster position="bottom-right" />
        </PreferencesProvider>
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
