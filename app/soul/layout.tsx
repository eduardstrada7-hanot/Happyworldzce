import type { Metadata } from 'next'
export const metadata: Metadata = {
  title: 'Soul — HappyWorld',
  description:
    'Study Edwin John Dingle’s eight key breaths, explore spiritual affirmations and practice illustrated Yin yoga sequences.',
}
export default function SoulLayout({ children }: { children: React.ReactNode }) {
  return children
}
