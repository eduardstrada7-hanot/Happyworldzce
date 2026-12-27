import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ArrowRight, ArrowUpRight, Search, X, ExternalLink, Heart } from 'lucide-react'
import { causes } from './causes'
import { findURL, matches, organizations, shopURL, imagePath } from './catalog'

export type Overlay = 'index' | 'contact' | null
const external = { target: '_blank', rel: 'noopener noreferrer' }
export function Dialog({
  close,
  children,
  label,
  detail,
}: {
  close: () => void
  children: ReactNode
  label: string
  detail: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const [leaving, leave] = useState(false)
  const dismiss = () => {
    if (document.documentElement.classList.contains('still')) close()
    else leave(true)
  }
  useEffect(() => {
    if (!leaving) return
    const timer = setTimeout(close, 185)
    return () => clearTimeout(timer)
  }, [leaving, close])
  useEffect(() => {
    const modal = ref.current!
    modal.showModal()
    return () => modal.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={label}
      className={(detail ? 'detail ' : '') + (leaving ? 'closing' : '')}
      onCancel={(e) => {
        e.preventDefault()
        dismiss()
      }}
      onClick={(e) => {
        if (e.target === ref.current) dismiss()
      }}
      data-lenis-prevent
    >
      <div className="sheet">
        <button className="circle dismiss" onClick={dismiss} aria-label="Close">
          <X size={19} />
        </button>
        {children}
      </div>
    </dialog>
  )
}

type Result = { name: string; profileUrl: string; location?: string }
type DirectoryPage = { matches: Result[]; source: string; more: boolean }

function MoreResults({ term }: { term: string }) {
  const [results, set] = useState<DirectoryPage | null>(null)
  const [loading, busy] = useState(false)
  const [error, warn] = useState(false)
  const [page, advance] = useState(0)
  const request = useRef<AbortController | null>(null)
  useEffect(() => () => request.current?.abort(), [])
  async function search() {
    const controller = new AbortController()
    request.current = controller
    busy(true)
    warn(false)
    try {
      const res = await fetch('/api/nonprofits?q=' + encodeURIComponent(term) + '&page=' + page, {
        signal: controller.signal,
      })
      if (!res.ok) throw Error()
      const data: DirectoryPage = await res.json()
      set({ ...data, matches: [...(results?.matches || []), ...data.matches] })
      advance(page + 1)
    } catch {
      if (!controller.signal.aborted) warn(true)
    } finally {
      busy(false)
    }
  }
  return (
    <div>
      {results && (
        <>
          <div className="kicker mt-6">
            {results.source === 'ProPublica' ? 'US nonprofits via ProPublica' : 'More on Every.org'}
          </div>
          {results.matches.length === 0 ? (
            <p className="py-4" role="status">
              No other nonprofits found.
            </p>
          ) : (
            <p className="py-3">
              {results.source === 'ProPublica'
                ? 'Open Charity Navigator to check each organization and its giving options.'
                : 'Visit an Every.org profile to see donation options.'}
            </p>
          )}
          {results.matches.map((n) => (
            <a className="entry" key={n.profileUrl} href={n.profileUrl} {...external}>
              <span className="flex-1">
                {n.name}
                <small>{n.location}</small>
              </span>
              <ExternalLink size={15} />
            </a>
          ))}
        </>
      )}
      {error && <p role="status">Search is unavailable. Try Every.org below.</p>}
      {term.length > 1 && (!results || results.more) && (
        <div>
          <button className="external" disabled={loading} onClick={search}>
            <Search size={16} />
            {loading ? 'Searching…' : results ? 'Load more results' : 'Search the wider directory'}
          </button>
        </div>
      )}
      <a className="external" href="https://www.every.org/search" {...external}>
        Browse nonprofits on Every.org <ArrowUpRight size={16} />
      </a>
    </div>
  )
}
export function Directory({ saved }: { saved: string[] }) {
  const [query, search] = useState('')
  const [category, filter] = useState('All')
  const byOrg = !!query.trim() || category === 'Saved'
  const results = byOrg
    ? organizations
        .filter(
          (org) =>
            (category === 'All' ||
              causes[org.which].category === category ||
              (category === 'Saved' &&
                (saved.includes(org.id) ||
                  (org.position === 0 && saved.includes(causes[org.which].id))))) &&
            matches(org, query),
        )
        .map((org) => ({
          name: org.name,
          info: causes[org.which].title + ' · ' + org.focus,
          i: org.which,
          id: org.id,
        }))
    : causes
        .map((c, i) => ({
          name: c.title,
          info: '10 organizations',
          i,
          id: undefined,
          category: c.category,
        }))
        .filter((c) => category === 'All' || category === c.category)
  return (
    <section className="directory">
      <p className="kicker">9 causes · 90 organizations</p>
      <h2>Explore causes</h2>
      <a href={findURL} className="findEntry">
        <Search size={16} />
        Find and compare charities <ArrowRight size={16} />
      </a>
      <label className="query">
        <Search size={19} />
        <input
          autoFocus
          placeholder="Search causes or nonprofits"
          aria-label="Search causes or nonprofits"
          type="search"
          value={query}
          maxLength={60}
          onChange={(e) => search(e.target.value)}
        />
      </label>
      <div className="filters">
        {['All', 'Health', 'Relief', 'Education', 'Nature', 'Saved'].map((v) => (
          <button className="filter" aria-pressed={category === v} onClick={() => filter(v)} key={v}>
            {v}
          </button>
        ))}
      </div>
      <div className="results" data-lenis-prevent>
        {results.map((c) => (
          <a className="entry" key={c.name} href={shopURL(c.i, c.id)}>
            <img src={imagePath('/art/' + c.i + '.webp')} alt="" width="74" height="48" />
            <span className="flex-1">
              {c.name}
              <small>{c.info}</small>
            </span>
            {c.id && saved.includes(c.id) && <Heart size={14} fill="currentColor" />}
            <ArrowUpRight size={19} />
          </a>
        ))}
        {!results.length && (
          <p role="status" className="py-5">
            {category === 'Saved' && !saved.length
              ? 'Select the heart on an organization to save it on this device.'
              : 'No matching causes. Try another search or filter.'}
          </p>
        )}
        {category === 'All' && <MoreResults key={query} term={query.trim()} />}
      </div>
    </section>
  )
}

const email = process.env.NEXT_PUBLIC_CONTACT_EMAIL
export function Contact() {
  const [subject, set] = useState('Nonprofit campaign')
  const [name, setName] = useState('')
  const [content, change] = useState('')
  const title = subject + ' — ' + name.trim()
  const body = content.trim()
  const href = email
    ? 'mailto:' + email + '?subject=' + encodeURIComponent(title) + '&body=' + encodeURIComponent(body)
    : 'https://github.com/eduardstrada7-hanot/Happyworldzce/issues/new?title=' +
      encodeURIComponent(title) +
      '&body=' +
      encodeURIComponent(body)
  return (
    <section className="contactForm">
      <p className="kicker">HappyWorld / Contact</p>
      <h2>Get in touch</h2>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (email) window.location.href = href
          else window.open(href, '_blank', 'noopener,noreferrer')
        }}
      >
        <label>
          Topic
          <select value={subject} onChange={(e) => set(e.target.value)}>
            {['Nonprofit campaign', 'Artist collaboration', 'Collector question', 'Other'].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <label>
          Organization or name
          <input
            value={name}
            maxLength={70}
            required
            onChange={(e) => setName(e.target.value)}
            placeholder="Your public name"
          />
        </label>
        <label>
          Message
          <textarea
            rows={4}
            value={content}
            required
            maxLength={600}
            onChange={(e) => change(e.target.value)}
            placeholder="Tell us about your idea or question."
          />
        </label>
        <p>
          {email
            ? 'Your email app will open a draft to ' + email + '.'
            : 'Review your message on GitHub before posting. Issues are public and require a GitHub account. Leave out private information.'}
        </p>
        <button className="cta" disabled={!body || !name.trim()}>
          {email ? 'Open email draft' : 'Continue to GitHub'} <ArrowRight />
        </button>
      </form>
    </section>
  )
}
