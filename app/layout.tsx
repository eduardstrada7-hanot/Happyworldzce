import type { Metadata, Viewport } from 'next'
import './globals.css'
import './shops.css'

export const metadata: Metadata = {
  title: 'HappyWorld — Art for Humanity',
  description:
    'Explore charitable causes, give directly, and discover digital art on Cardano from nonprofits and artists.',
}
export const viewport: Viewport = { themeColor: '#030614', width: 'device-width', initialScale: 1 }
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
