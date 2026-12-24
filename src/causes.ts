export type Edition = {
  artist: string
  proceeds: string
  payUrl: string
}
export type Cause = {
  id: string
  title: string
  org: string
  about: string
  donate: string
  hue: string
  artwork: string
  category: string
  edition?: Edition
}

// Listing an organization does not open a sale. Add an edition only after
// the organization approves the art, payment destination and proceeds.
export const causes: Cause[] = [
  {
    id: 'water',
    title: 'Clean Water',
    org: 'charity: water',
    category: 'Health',
    artwork: 'First Drop',
    hue: '#23caff',
    donate: 'https://www.charitywater.org/donate',
    about:
      'Local teams build wells, pipe systems and other water projects so more families can get safe drinking water close to home.',
  },
  {
    id: 'health',
    title: 'Medical Aid',
    org: 'Doctors Without Borders',
    category: 'Health',
    artwork: 'Pulse',
    hue: '#ff385c',
    donate: 'https://www.doctorswithoutborders.org/get-involved/ways-to-give',
    about:
      'Medical teams care for people caught in conflict, epidemics and natural disasters, including communities cut off from routine care.',
  },
  {
    id: 'wildlife',
    title: 'Wildlife',
    org: 'World Wildlife Fund',
    category: 'Nature',
    artwork: 'Forest Guardian',
    hue: '#3feab0',
    donate: 'https://www.worldwildlife.org/',
    about:
      'WWF works with local communities to protect threatened species and the forests, rivers and oceans they depend on.',
  },
  {
    id: 'children',
    title: 'Childhood',
    org: 'UNICEF USA',
    category: 'Education',
    artwork: 'Star Chaser',
    hue: '#ff79ac',
    donate: 'https://www.unicefusa.org/?form=donate',
    about:
      'UNICEF USA supports work to get children vaccines, nutrition, clean water and a chance to keep learning through emergencies.',
  },
  {
    id: 'refuge',
    title: 'Safe Passage',
    org: 'International Rescue Committee',
    category: 'Relief',
    artwork: 'The Crossing',
    hue: '#a684ff',
    donate: 'https://www.rescue.org/?form=donate',
    about:
      'The IRC helps families uprooted by conflict and disaster find safety, access essential services and rebuild in a new community.',
  },
  {
    id: 'hunger',
    title: 'Food Relief',
    org: 'World Central Kitchen',
    category: 'Relief',
    artwork: 'Harvest Light',
    hue: '#ffc452',
    donate: 'https://wck.org/donate/',
    about:
      'Local cooks and volunteer teams prepare fresh meals for people facing disasters, displacement and other emergencies.',
  },
  {
    id: 'learning',
    title: 'Education',
    org: 'Room to Read',
    category: 'Education',
    artwork: 'Flight of Words',
    hue: '#628aff',
    donate: 'https://www.roomtoread.org/donate/',
    about:
      'Room to Read helps children learn to read in their own language and supports girls as they finish school and plan their futures.',
  },
  {
    id: 'shelter',
    title: 'Housing',
    org: 'Habitat for Humanity',
    category: 'Relief',
    artwork: 'Coming Home',
    hue: '#f87aac',
    donate: 'https://www.habitat.org/support',
    about:
      'Families work alongside volunteers to build and repair homes and help make safe, affordable housing more widely available.',
  },
  {
    id: 'ocean',
    title: 'Oceans',
    org: 'Oceana',
    category: 'Nature',
    artwork: 'Song of the Deep',
    hue: '#00ded6',
    donate: 'https://oceana.org/ways-to-give/',
    about:
      'Oceana brings science and public advocacy together to protect marine habitats, prevent overfishing and reduce plastic pollution.',
  },
]
export function approvedPayLink(edition?: Edition) {
  if (!edition?.artist.trim() || !edition.proceeds.trim()) return
  try {
    const url = new URL(edition.payUrl)
    if (
      url.origin === 'https://pay.nmkr.io' &&
      !url.username &&
      !url.password &&
      (url.searchParams.get('p') || url.pathname.length > 1)
    )
      return url.href
  } catch {
    return
  }
}
export const first = 2,
  last = first + causes.length - 1,
  lab = last + 1,
  finale = lab + 1,
  end = finale + 1
export const stops = [0, 1, first, lab, finale, end]
export const scenes = ['Home', 'Our mission', 'Explore', 'About', 'Emblem', 'Contact']
export const number = (i: number) => String(i).padStart(2, '0')
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
export const smooth = (a: number, b: number, x: number) => {
  const v = clamp((x - a) / (b - a))
  return v * v * (3 - 2 * v)
}
export type Journey = {
  p: number
  mx: number
  my: number
  zoom: number
  selected: number
  paused: boolean
  boost: number
  hover: boolean
  compact: boolean
}
