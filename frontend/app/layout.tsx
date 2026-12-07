import type { Metadata, Viewport } from 'next'
import { Inter, Plus_Jakarta_Sans } from 'next/font/google'
import './globals.css'
import { Providers } from './providers'
import { Toaster } from '@/components/ui/toaster'

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-sans',
  display: 'swap',
})

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-display',
  display: 'swap',
  weight: ['500', '600', '700', '800'],
})

export const metadata: Metadata = {
  title: {
    default: 'ChefOnDemand — Professional Chefs, At Your Home',
    template: '%s | ChefOnDemand',
  },
  description:
    'Book a verified professional chef to cook at your home. Customised menus, premium ingredients, unforgettable dining experiences.',
  keywords: [
    'chef on demand',
    'private chef',
    'home chef',
    'personal chef',
    'book a chef',
    'home cooking',
  ],
  authors: [{ name: 'ChefOnDemand' }],
  creator: 'ChefOnDemand',
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    url: 'https://chefondemand.in',
    siteName: 'ChefOnDemand',
    title: 'ChefOnDemand — Professional Chefs, At Your Home',
    description:
      'Book a verified professional chef to cook at your home. Customised menus, premium ingredients, unforgettable dining experiences.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'ChefOnDemand — Professional Chefs, At Your Home',
    description:
      'Book a verified professional chef to cook at your home.',
  },
  robots: {
    index: true,
    follow: true,
  },
}

export const viewport: Viewport = {
  themeColor: [
    { color: '#ffffff' },
  ],
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" suppressHydrationWarning className={`${inter.variable} ${jakarta.variable}`}>
      <body className="min-h-screen bg-background font-sans antialiased">
        <Providers>
          {children}
          <Toaster />
        </Providers>
      </body>
    </html>
  )
}
