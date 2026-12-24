import type { NextRequest } from 'next/server'

type RecordRow = { ein: number | string; name: string; city: string; state: string }
type EveryRow = { name: string; profileUrl: string }

export async function GET(req: NextRequest) {
  const query = req.nextUrl.searchParams.get('q')?.trim()
  const page = Number(req.nextUrl.searchParams.get('page') || 0)
  if (
    !query ||
    query.length < 2 ||
    query.length > 60 ||
    !Number.isInteger(page) ||
    page < 0 ||
    page > 10000
  )
    return Response.json({ error: 'Invalid search.' }, { status: 400 })
  const key = process.env.EVERY_ORG_PUBLIC_KEY
  try {
    const url = key
      ? new URL('https://partners.every.org/v0.2/search/' + encodeURIComponent(query))
      : new URL('https://projects.propublica.org/nonprofits/api/v2/search.json')
    if (key) {
      url.searchParams.set('apiKey', key)
    } else {
      url.searchParams.set('q', query)
      url.searchParams.set('c_code[id]', '3')
      url.searchParams.set('page', String(page))
    }
    const response = await fetch(url, { signal: AbortSignal.timeout(6500), next: { revalidate: 3600 } })
    if (!response.ok) throw Error()
    const data = await response.json()
    if (key) {
      const matches = (data.nonprofits as EveryRow[])
        .filter((n) => n.name && /^https:\/\/(www\.)?every\.org\//.test(n.profileUrl))
        .map(({ name, profileUrl }) => ({ name, profileUrl }))
      return Response.json({ matches, more: false, source: 'Every.org' })
    }
    const matches = (data.organizations as RecordRow[])
      .filter((n) => n.name && /^\d{1,9}$/.test(String(n.ein)))
      .map((row) => {
        const ein = String(row.ein).padStart(9, '0')
        return {
          name: row.name,
          location: [row.city, row.state].filter(Boolean).join(', '),
          profileUrl: 'https://www.charitynavigator.org/ein/' + ein,
        }
      })
    return Response.json({ matches, more: page + 1 < data.num_pages, source: 'ProPublica' })
  } catch {
    return Response.json({ error: 'Directory is temporarily unavailable.' }, { status: 503 })
  }
}
