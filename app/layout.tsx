import type { Metadata, Viewport } from 'next'
import './globals.css'
import './shops.css'
import './exhibit.css'
import './finder.css'
import './studio.css'
import './key-breaths/key-breaths.css'

export const metadata: Metadata = {
  title: 'HappyWorld — Art for Humanity',
  description:
    'Explore nine causes, meet 90 organizations and discover HappyWorld’s independent art previews.',
}
export const viewport: Viewport = { themeColor: '#030614', width: 'device-width', initialScale: 1 }
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
