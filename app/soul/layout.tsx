import type { Metadata } from 'next'
export const metadata: Metadata = {
  title: 'Soul — HappyWorld',
  description:
    'A guided daily ritual of eight gentle breathing practices, Yin yoga, mobility and a reflection to take with you.',
}
export default function SoulLayout({ children }: { children: React.ReactNode }) {
  return children
}
