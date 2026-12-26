import { notFound } from 'next/navigation'
import { routeList, getShop } from '../../../src/catalog'
import { causes } from '../../../src/causes'
import Shop from '../../../src/Shop'
type Props = { params: Promise<{ path: string[] }> }
export const dynamicParams = false
export function generateStaticParams() {
  return routeList.map((path) => ({ path }))
}
export async function generateMetadata({ params }: Props) {
  const entry = getShop((await params).path)
  if (!entry) notFound()
  const { org, which } = entry
  return {
    title: (org?.name || causes[which].title) + ' — HappyWorld',
    description: org?.mission || 'Browse ten organizations and their HappyWorld art previews.',
  }
}
export default async function Page({ params }: Props) {
  const entry = getShop((await params).path)
  if (!entry) notFound()
  return <Shop {...entry} />
}
