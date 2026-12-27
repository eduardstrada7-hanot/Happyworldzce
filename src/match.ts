import { organizations, type Organization } from './catalog'
import { causes } from './causes'
import { programs, methods, groups, type Method, type Group } from './programs'

export type Filters = { q: string; cause: string; how: Method[]; who: Group[] }
export const empty: Filters = { q: '', cause: '', how: [], who: [] }
export function describe(f: Filters) {
  return (
    [
      f.q.trim(),
      causes.find((c) => c.id === f.cause)?.title,
      ...f.how.map((key) => methods[key]),
      ...f.who.map((key) => groups[key]),
    ]
      .filter(Boolean)
      .join(' · ') || 'All organizations'
  )
}

const ignore = new Set(
  'a an and are at by do for from get give giving help helps i in into is it like looking me my of on please provide provides providing support supporting access go people need needs more helping that the their to want who with would charity charities nonprofit nonprofits organizations organization donate donating donations donation find fund fundraise'.split(
    ' ',
  ),
)
const equivalents = [
  'children kids child youth childhood kid young',
  'families family',
  'women woman female',
  'girls girl',
  'school schooling schools schoolchildren',
  'students student pupils',
  'education educational learning',
  'build building builds construction constructing',
  'repairs repair repairing repaired fix fixing',
  'wells well borehole boreholes',
  'water drinking',
  'tap taps faucet faucets',
  'drill drilling drilled digging dig',
  'loans loan microloans microfinance',
  'household households',
  'hygiene handwashing',
  'pump pumps',
  'toilets toilet',
  'emergency emergencies disaster disasters crisis urgent',
  'refugees refugee displaced displacement',
  'animals animal wildlife',
  'oceans ocean marine sea seas',
  'reefs reef',
  'turtles turtle',
  'elephants elephant',
  'tigers tiger',
  'gorillas gorilla',
  'cleanup cleaning cleanups',
  'supplies materials',
  'books book',
  'teachers teacher',
  'food hunger hungry',
  'meals meal lunches lunch',
  'older seniors elderly senior elders',
  'community communities',
  'homes home houses house',
  'homelessness homeless unhoused',
  'camps camp',
  'clinics clinic',
  'medical medicine healthcare health',
  'surgeries surgery surgical',
  'doctors doctor physicians',
  'africa african',
  'protection protect protecting',
  'mentors mentoring mentor',
  'rights right',
  'jobs employment job',
  'habitats habitat',
  'rescue rescuing',
  'usa us',
]
const dictionary = new Map<string, string>()
for (const line of equivalents) {
  const [primary, ...rest] = line.split(' ')
  for (const word of rest) dictionary.set(word, primary)
}
function normalize(s: string) {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f’']/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}
function tokenize(s: string) {
  return Array.from(
    new Set(
      normalize(s)
        .replace(/\bclean (drinking )?water\b/g, 'water')
        .replace(/\bsafe (drinking )?water\b/g, 'water')
        .replace(/\bunited states( of america)?\b/g, 'usa')
        .replace(/\bdisaster relief\b/g, 'disaster')
        .replace(/\blegal (aid|assistance|help|services)\b/g, 'legal')
        .replace(/\bhealth care\b/g, 'health')
        .replace(/\bnon profit(s)?\b/g, 'nonprofit')
        .split(' ')
        .filter((w) => w && !ignore.has(w))
        .map((w) => dictionary.get(w) ?? w),
    ),
  )
}

// Each concept counts once, at its strongest source. Generic category matches
// carry less weight than an organization name or a specific program focus.
const index = organizations.map((org) => {
  const p = programs[org.id]
  const fields = [
    causes[org.which].title,
    [...p.who.map((k) => groups[k]), ...p.how.map((k) => methods[k].split(' & ')[0])].join(' '),
    org.mission,
    p.terms,
    org.focus,
    org.name + ' ' + org.id,
  ]
  const weights = new Map<string, number>()
  fields.forEach((field, i) => tokenize(field).forEach((word) => weights.set(word, i + 1)))
  return { org, p, weights, name: normalize(org.name) }
})

export function search(f: Filters) {
  const query = normalize(f.q)
  const words = tokenize(f.q)
  const exact = index.some((entry) => entry.name === query)
  const hits = index.flatMap(({ org, p, weights, name }) => {
    if (exact && name !== query) return []
    if (f.cause && causes[org.which].id !== f.cause) return []
    const approach = f.how.filter((k) => p.how.includes(k))
    const audience = f.who.filter((k) => p.who.includes(k))
    if ((f.how.length && !approach.length) || (f.who.length && !audience.length)) return []
    const nameHit = !!query && (name.includes(query) || normalize(org.id) === query)
    if (f.q.trim() && !nameHit && (!words.length || !words.every((w) => weights.has(w)))) return []
    const score = words.reduce((sum, w) => sum + (weights.get(w) ?? 0), 0)
    const bonus = name === query ? 1000 : nameHit ? 100 : 0
    return [
      {
        org,
        approach,
        audience,
        concepts: nameHit ? ['Organization name'] : words,
        score: score + bonus,
        priorities: approach.length + audience.length,
      },
    ]
  })
  return hits.sort(
    (a, b) =>
      b.priorities - a.priorities ||
      b.score - a.score ||
      a.org.position - b.org.position ||
      a.org.which - b.org.which,
  )
}
export type Hit = ReturnType<typeof search>[number]

type Snapshot = Record<string, { name: string; summary: string }>
export type Watch = { filters: Filters; when: number; seen: Snapshot }
export function fingerprint(f: Filters) {
  return JSON.stringify([normalize(f.q), f.cause, [...f.how].sort(), [...f.who].sort()])
}
export function track(filters: Filters): Watch {
  const seen: Snapshot = {}
  for (const { org } of search(filters)) {
    seen[org.id] = {
      name: org.name,
      summary: JSON.stringify([
        org.name,
        org.focus,
        org.mission,
        org.website,
        causes[org.which].title,
        programs[org.id],
      ]),
    }
  }
  return { filters, when: Date.now(), seen }
}
export function changes(watch: Watch) {
  const before = watch.seen,
    now = track(watch.filters).seen
  const added = Object.keys(now)
    .filter((k) => !before[k])
    .map((k) => now[k].name)
  const updated = Object.keys(now)
    .filter((k) => before[k] && before[k].summary !== now[k].summary)
    .map((k) => now[k].name)
  const removed = Object.keys(before)
    .filter((k) => !now[k])
    .map((k) => before[k].name)
  return { added, updated, removed, count: added.length + updated.length + removed.length }
}

export function isWatch(item: Watch) {
  const f = item?.filters
  return (
    typeof f?.q === 'string' &&
    (f.cause === '' || causes.some((c) => c.id === f.cause)) &&
    Array.isArray(f.how) &&
    f.how.every((k) => Object.hasOwn(methods, k)) &&
    Array.isArray(f.who) &&
    f.who.every((k) => Object.hasOwn(groups, k)) &&
    Number.isFinite(item.when) &&
    !!item.seen &&
    typeof item.seen === 'object' &&
    Object.values(item.seen).every((v) => typeof v?.name === 'string' && typeof v.summary === 'string')
  )
}
export const inList = (org: Organization, saved: string[]) =>
  saved.includes(org.id) || (org.position === 0 && saved.includes(causes[org.which].id))
