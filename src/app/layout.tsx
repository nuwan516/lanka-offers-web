import type { Metadata, Viewport } from 'next'
import { Schibsted_Grotesk, Noto_Sans_Sinhala, Noto_Sans_Tamil } from 'next/font/google'
import './globals.css'
import { Header } from '@/components/layout/header'
import { Footer } from '@/components/layout/footer'
import { MobileNav } from '@/components/layout/mobile-nav'
import { EngagementDrawer } from '@/components/engagement/engagement-drawer'
import { SeasonalOverlay } from '@/components/engagement/seasonal-overlay'
import { TopBarBanner } from '@/components/engagement/top-bar-banner'
import { I18nProvider } from '@/i18n'
import { ThemeProvider } from '@/components/theme-provider'
import { InlineScript } from '@/components/inline-script'
import { THEME_INIT_SCRIPT } from '@/lib/theme-init'

const display = Schibsted_Grotesk({
  subsets: ['latin'],
  variable: '--font-latin',
  display: 'swap',
})
const sinhala = Noto_Sans_Sinhala({
  subsets: ['sinhala'],
  variable: '--font-sinhala',
  display: 'swap',
})
const tamil = Noto_Sans_Tamil({ subsets: ['tamil'], variable: '--font-tamil', display: 'swap' })

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, '') || 'https://lanka-offers.me'
  ),
  title: {
    default: 'Lanka Offers - Sri Lanka Bank Card Offers',
    template: '%s | Lanka Offers',
  },
  description:
    'Find current credit and debit card offers from Sri Lankan banks: dining, hotels, groceries and more, with validity dates and original bank sources.',
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  // Native scrollbars, date pickers and form controls follow the active theme.
  colorScheme: 'light dark',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#fffaf7' },
    { media: '(prefers-color-scheme: dark)', color: '#0f0c0d' },
  ],
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${display.variable} ${sinhala.variable} ${tamil.variable}`}
    >
      <body className="min-h-svh bg-background font-sans text-foreground antialiased">
        <InlineScript html={THEME_INIT_SCRIPT} />
        <ThemeProvider>
          <I18nProvider>
            <div className="flex min-h-svh flex-col">
              <TopBarBanner />
              <Header />
              <main id="main" className="flex-1 scroll-mt-16 pb-24 md:pb-0">
                {children}
              </main>
              <Footer />
              <MobileNav />
              <EngagementDrawer />
              <SeasonalOverlay />
            </div>
          </I18nProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
