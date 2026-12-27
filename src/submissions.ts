import { causes } from './causes'
import { organizations, offline, shopURL } from './catalog'

export const studioURL = (offline ? '#' : '/') + 'studio'
export const gallery = (view: string, id = '') =>
  studioURL + '?view=' + view + (id ? '&id=' + encodeURIComponent(id) : '')
export const maxBytes = 4 * 1024 * 1024
export const formats = ['image/png', 'image/jpeg', 'image/webp']
export type Recipient = { id: string; which: number; name: string; website: string }
export type Proposal = { org: Recipient; title: string; story: string; share: number; price: number }
export type Work = Proposal & { id: string; artist: string; created: number; image: string }
export type Album = { local: boolean; artist: string; works: Work[] }
export const orgPage = (o: Recipient) =>
  o.id.startsWith('site-') ? gallery('charity', o.id) : shopURL(o.which, o.id)
export function handle(name: string) {
  if (!/^[a-z0-9][a-z0-9_-]{2,29}$/i.test(name.trim()))
    throw Error('Use 3–30 letters, numbers, underscores or hyphens. Start with a letter or number.')
  return name.trim().toLowerCase()
}
function field(f: FormData, name: string, limit: number, required = false) {
  const v = f.get(name)
  const text = typeof v === 'string' ? v.trim() : ''
  if ((required && !text) || text.length > limit) throw Error('Please check the ' + name + ' field.')
  return text
}
const host = (website: string) => new URL(website).hostname.replace(/^www\./, '')
export function recipient(f: FormData): Recipient {
  const id = field(f, 'organization', 120, true)
  let item = organizations.find((o) => o.id === id)
  if (id === 'site') {
    const raw = field(f, 'website', 255, true)
    const warning = 'Enter the public website of the charity, such as https://example.org.'
    let u: URL
    try {
      u = new URL(/^https?:\/\//i.test(raw) ? raw : 'https://' + raw)
    } catch {
      throw Error(warning)
    }
    const domain = host(u.href)
    if (
      !/^([a-z0-9][a-z0-9-]*\.)+[a-z]{2,}$/i.test(domain) ||
      u.port ||
      u.username ||
      u.password ||
      !['https:', 'http:'].includes(u.protocol) ||
      /[\s\\]/.test(raw)
    )
      throw Error(warning)
    item = organizations.find((o) => host(o.website) === domain)
    if (!item) {
      const which = causes.findIndex((c) => c.id === field(f, 'cause', 30))
      if (which < 0) throw Error('Choose a cause for this charity.')
      return {
        id: 'site-' + domain,
        which,
        name: field(f, 'name', 80) || domain,
        website: 'https://' + u.hostname + u.pathname,
      }
    }
  }
  if (!item) throw Error('Select an organization or add a website.')
  const { name, which, website } = item
  return { id: item.id, name, which, website }
}
export function proposal(f: FormData): Proposal {
  if (f.get('rights') !== 'on') throw Error('Confirm that you have the right to share this work.')
  const title = field(f, 'title', 70, true),
    story = field(f, 'story', 420)
  const price = Number(field(f, 'price', 7, true)),
    share = Number(field(f, 'share', 3, true))
  if (
    !Number.isInteger(price) ||
    price < 1 ||
    price > 1000000 ||
    !Number.isInteger(share) ||
    share < 1 ||
    share > 100
  )
    throw Error('Check the proposed price and charity percentage.')
  return { title, story, org: recipient(f), price, share }
}
export function checkFile(file: File | null) {
  if (!file || !file.size || !formats.includes(file.type) || file.size > maxBytes)
    throw Error('Choose a PNG, JPG or WebP up to 4 MB.')
}
