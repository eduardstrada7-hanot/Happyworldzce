import { causes, type Edition } from './causes'
import groups from './roster.json'

declare const __files: Record<string, string>
export const offline = typeof __files !== 'undefined'
export const imagePath = (path: string) => (offline ? __files[path] : path)

export const roster = groups.map((rows, which) =>
  rows.map((org, position) => ({
    ...org,
    which,
    position,
    seed: which * 10 + position + 1,
  })),
)
export type Organization = (typeof roster)[number][number]
export const organizations = roster.flat()
export const intros = [
  'Meet the groups bringing safe water closer to home, from the first well to the people who keep it running.',
  'Explore teams delivering emergency treatment, training local clinicians and making surgery accessible.',
  'From the forest floor to the savanna, meet the people working to protect species and their habitats.',
  'Discover programs giving children a safer start, a mentor to turn to and space to dream.',
  'Find organizations helping people forced from home reach safety and start again.',
  'Explore the kitchens, food banks and farming programs that put meals on the table.',
  'Meet the people putting books in children’s hands and opening classrooms to more learners.',
  'Explore projects that connect people with emergency shelter, affordable homes and lasting support.',
  'Dive into coral conservation, coastal protection and the rescue of marine wildlife.',
]
export const shopURL = (which: number, id?: string) =>
  (offline ? '#' : '/') + 'causes/' + causes[which].id + (id ? '/' + id : '')
export const backURL = (which: number) => (offline ? '' : '/') + '#gallery/' + causes[which].id
export const matches = (org: Organization, search: string) =>
  [org.name, org.focus, org.series, causes[org.which].title, org.id]
    .join(' ')
    .toLowerCase()
    .includes(search.trim().toLowerCase())
export const routeList = roster.flatMap((rows, i) => {
  const id = causes[i].id
  return [[id], ...rows.map((org) => [id, org.id])]
})
export function getShop(path: string[]) {
  const which = causes.findIndex((c) => c.id === path[0])
  if (which < 0 || path.length > 2) return null
  const org = roster[which].find((o) => o.id === path[1])
  if (path.length === 2 && !org) return null
  return { which, org }
}
// A live release is configured per work, never for all organizations in a cause.
export const releases: Partial<Record<string, Edition & { image: string }>> = {}
export const titles = [
  ['The Source', 'Watershed', 'Flow State'],
  ['Heart of Glass', 'First Light', 'Rhythm'],
  ['In the Canopy', 'Habitat', 'Wild Patterns'],
  ['Wishing Star', 'Daybreak', 'Echoes of Play'],
  ['The Vessel', 'Other Shores', 'Wayfinding'],
  ['Golden Grain', 'The Valley', 'Seed to Seed'],
  ['Open Book', 'Discovery', 'Ideas in Orbit'],
  ['Hearth', 'The Clearing', 'Blueprint'],
  ['Deep Blue', 'High Tide', 'Ocean Current'],
]
