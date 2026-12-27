'use client'

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  Check,
  ChevronDown,
  CircleHelp,
  Columns2,
  Heart,
  Search,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react'
import { Dialog } from './dialogs'
import { Logo } from './Logo'
import { Art } from './Print'
import { causes } from './causes'
import {
  homeURL,
  imagePath,
  pageOptions,
  shopURL,
  coverWork,
  organizations,
  type Organization,
} from './catalog'
import { methods, groups, programs } from './programs'
import {
  changes,
  describe,
  empty,
  fingerprint,
  inList,
  isWatch,
  search,
  track,
  type Filters,
  type Hit,
  type Watch,
} from './match'

const external = { target: '_blank', rel: 'noopener noreferrer' }
const savedKey = 'hw-saved',
  watchKey = 'hw-tracked-v1'
const samples = ['Wells in Africa', 'School meals', 'Ocean plastic', 'Refugee legal aid']
const guides = {
  'How matches work': (
    <div className="fGuide">
      <p>
        Search by name or describe the work you want to support. Try “water loans” and “emergency water”
        to see two different approaches to the same cause.
      </p>
      <h3>What counts as a match</h3>
      <p>
        We look for all meaningful words, including common synonyms, or a matching name. Each filter
        group must match. Within a group, any chosen option counts. Organizations matching more choices
        appear first.
      </p>
      <h3>How we order results</h3>
      <p>
        After your filters, we prioritize names and specific program details over broad cause labels.
        Ties rotate through causes in directory order. With no preferences, we rotate through the nine
        causes. Nobody pays for placement.
      </p>
      <h3>What to check before giving</h3>
      <p>
        HappyWorld summarizes selected programs from organization websites. A location may refer to just
        one project. Our directory is incomplete and does not measure effectiveness, financial health or
        tax eligibility. Check the organization’s current reports, costs and whether you can direct a
        gift to that project.
      </p>
      <p>
        Illustrations are independent HappyWorld art previews. A listing does not imply a partnership.
      </p>
    </div>
  ),
}
function toggle<T>(arr: T[], key: T) {
  return arr.includes(key) ? arr.filter((v) => v !== key) : [...arr, key]
}
function read(key: string) {
  try {
    const data = JSON.parse(localStorage.getItem(key) || '[]')
    return Array.isArray(data) ? data : []
  } catch {
    return []
  }
}
function LinkOut({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} {...external}>
      {children} <ArrowUpRight size={15} />
    </a>
  )
}
function HeartButton({ org, on, click }: { org: Organization; on: boolean; click: () => void }) {
  return (
    <button
      className="fHeart"
      aria-label={(on ? 'Unsave ' : 'Save ') + org.name}
      aria-pressed={on}
      title={on ? 'Remove from saved' : 'Save organization'}
      onClick={click}
    >
      <Heart size={18} fill={on ? 'currentColor' : 'none'} />
    </button>
  )
}

function Comparison({
  chosen,
  save,
  saved,
}: {
  chosen: Organization[]
  save: (org: Organization) => void
  saved: string[]
}) {
  const rows: [string, (org: Organization) => ReactNode][] = [
    ['Program', (o) => o.focus],
    ['Approach', (o) => programs[o.id].how.map((k) => methods[k]).join(' · ')],
    ['Who benefits', (o) => programs[o.id].who.map((k) => groups[k]).join(' · ')],
    ['What they do', (o) => o.mission],
    [
      'Sources',
      (o) => {
        const ref = programs[o.id].evidence
        return (
          <>
            {ref && (
              <div>
                {ref.text} <LinkOut href={ref.url}>Read program</LinkOut>
              </div>
            )}
            <LinkOut href={o.website}>Official website</LinkOut>
          </>
        )
      },
    ],
    ['Collection', (o) => <LinkOut href={shopURL(o.which, o.id)}>{o.series}</LinkOut>],
  ]
  return (
    <>
      <p>Compare the featured programs. Check each organization’s latest reports before deciding.</p>
      <div className="fScroll" role="region" aria-label="Program comparison" tabIndex={0}>
        <table>
          <thead>
            <tr>
              {chosen.map((o) => (
                <th scope="col" key={o.id}>
                  <HeartButton org={o} on={inList(o, saved)} click={() => save(o)} />
                  {o.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(([label, render]) => (
              <tr key={label}>
                {chosen.map((o) => (
                  <td key={o.id}>
                    <small>{label}</small>
                    {render(o)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}
function Facet<K extends string>({
  label,
  options,
  value,
  update,
  hits,
  keys,
}: {
  label: string
  options: Record<K, string>
  value: K[]
  update: (v: K[]) => void
  hits: Hit[]
  keys: (o: Organization) => K[]
}) {
  return (
    <fieldset>
      <legend>{label}</legend>
      {(Object.keys(options) as K[]).map((k) => {
        const count = hits.filter((h) => keys(h.org).includes(k)).length
        return (
          <label key={k}>
            <input
              type="checkbox"
              checked={value.includes(k)}
              onChange={() => update(toggle(value, k))}
              aria-label={options[k]}
            />
            <span>{options[k]}</span>
            <small>{count}</small>
          </label>
        )
      })}
    </fieldset>
  )
}
function Result({
  hit,
  saved,
  save,
  selected,
  locked,
  compare,
  filtered,
}: {
  hit: Hit
  saved: boolean
  save: () => void
  selected: boolean
  locked: boolean
  compare: () => void
  filtered: boolean
}) {
  const { org, approach, audience, concepts } = hit
  const p = programs[org.id]
  const tags = [...approach.map((k) => methods[k]), ...audience.map((k) => groups[k]), ...concepts]
  const link = shopURL(org.which, org.id)
  return (
    <article className="fResult">
      <a href={link} className="fTile" aria-label={'Explore ' + org.series} {...external}>
        <Art org={org} size={200} work={coverWork(org)} />
      </a>
      <div className="fIdentity">
        <div className="fType">
          {causes[org.which].title} <span>/</span> {org.focus}
        </div>
        <h3>{org.name}</h3>
      </div>
      <HeartButton org={org} on={saved} click={save} />
      <div className="fSummary">
        <p>{org.mission}</p>
        {filtered && tags.length ? (
          <>
            <div className="fReasons">
              <Check size={15} /> <b>Matches</b> <span className="fTags">{tags.join(' · ')}</span>
            </div>
            {p.evidence && <p className="fExample">{p.evidence.text}</p>}
          </>
        ) : (
          <div className="fReasons">
            {p.how.map((k) => methods[k]).join(' · ')} <span>/</span>{' '}
            {p.who.map((k) => groups[k]).join(' · ')}
          </div>
        )}
      </div>
      <div className="fActions">
        <button
          onClick={compare}
          disabled={locked}
          aria-pressed={selected}
          aria-label={'Compare ' + org.name}
        >
          {selected ? <Check size={15} /> : <Columns2 size={15} />} {selected ? 'Selected' : 'Compare'}
        </button>
        <LinkOut href={org.website}>Official website</LinkOut>
        {p.evidence && <LinkOut href={p.evidence.url}>Program source</LinkOut>}
        <LinkOut href={link}>View collection</LinkOut>
      </div>
    </article>
  )
}
export default function Finder() {
  const [f, set] = useState<Filters>(empty)
  const [limit, more] = useState(8)
  const [saved, save] = useState<string[]>([])
  const [watched, remember] = useState<Watch[]>([])
  const [selected, choose] = useState<Organization[]>([])
  const [expanded, expand] = useState(false)
  const [modal, show] = useState<'My list' | 'Compare organizations' | 'How matches work' | null>(null)
  const [notice, tell] = useState('')
  const [alphabetic, sort] = useState(false)
  const [ready, loaded] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const resultTop = useRef<HTMLDivElement>(null)
  const hits = useMemo(() => search(f), [f])
  const ranked = alphabetic
    ? [...hits].sort((a, b) => a.org.name.localeCompare(b.org.name, 'en'))
    : hits
  const allMethods = useMemo(() => search({ ...f, how: [] }), [f])
  const allGroups = useMemo(() => search({ ...f, who: [] }), [f])
  const filtered = !!(f.cause || f.how.length || f.who.length || f.q.trim())
  const favorites = organizations.filter((o) => inList(o, saved))
  const reports = useMemo(() => watched.map(changes), [watched])
  const alerts = reports.filter((r) => r.count > 0).length
  const tracking = watched.some((w) => fingerprint(w.filters) === fingerprint(f))
  useEffect(() => {
    const cause = pageOptions().get('cause')
    if (cause && causes.some((c) => c.id === cause)) set({ ...empty, cause })
    const sync = () => {
      save(read(savedKey).filter((v) => typeof v === 'string'))
      remember(read(watchKey).filter(isWatch))
    }
    sync()
    loaded(true)
    window.addEventListener('storage', sync)
    window.addEventListener('pageshow', sync)
    return () => {
      window.removeEventListener('storage', sync)
      window.removeEventListener('pageshow', sync)
    }
  }, [])
  function write(key: string, value: unknown) {
    try {
      localStorage.setItem(key, JSON.stringify(value))
      tell('')
      return true
    } catch {
      tell('Could not save. Check your browser’s storage settings or remove a tracked search.')
      return false
    }
  }
  function favorite(org: Organization) {
    const ids = read(savedKey).filter((id): id is string => typeof id === 'string')
    const next = inList(org, ids)
      ? ids.filter((id) => id !== org.id && (org.position !== 0 || id !== causes[org.which].id))
      : [...ids, org.id]
    if (write(savedKey, next)) save(next)
  }
  function update(next: Partial<Filters>) {
    set({ ...f, ...next })
    more(8)
    tell('')
  }
  function watches(next: Watch[]) {
    if (write(watchKey, next)) {
      remember(next)
      return true
    }
    return false
  }
  function run(filters: Filters) {
    update(filters)
    sort(false)
    show(null)
    window.scrollTo({ top: 0, behavior: 'instant' })
  }
  function compare(org: Organization) {
    choose((current) => toggle(current, org))
  }
  function clear() {
    update(empty)
    input.current?.focus()
  }
  return (
    <main className="finder">
      <div className="fHero">
        <div
          className="fPhoto"
          style={{ backgroundImage: 'url(' + imagePath('/collections/compass.webp') + ')' }}
        />
        <div className="fWrap">
          <div className="fTop">
            <a className="brand" href={homeURL}>
              <Logo small />
              HappyWorld
            </a>
            <a href={homeURL} className="fBack">
              <ArrowLeft size={16} />
              Home
            </a>
            <button className="fPill" onClick={() => show('My list')}>
              <Bookmark size={16} /> My list{' '}
              {alerts > 0 ? (
                <span className="fAlert">{alerts} updated</span>
              ) : (
                favorites.length + watched.length || ''
              )}
            </button>
          </div>
          <div className="fIntro">
            <div className="fType">
              <i />
              {causes.length} causes · {organizations.length} organizations
            </div>
            <h1>
              Find your <em>cause.</em>
            </h1>
            <p>Search by the work you care about and who you want to help.</p>
            <form
              role="search"
              className="fSearch"
              onSubmit={(e) => {
                e.preventDefault()
                input.current?.blur()
                resultTop.current?.scrollIntoView({ block: 'start' })
              }}
            >
              <Search size={22} />
              <input
                ref={input}
                type="search"
                autoComplete="off"
                spellCheck={false}
                aria-label="Search charities and programs"
                placeholder="Try “emergency water” or a name"
                maxLength={120}
                value={f.q}
                onChange={(e) => update({ q: e.target.value })}
              />
              {f.q && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => {
                    update({ q: '' })
                    input.current?.focus()
                  }}
                >
                  <X size={18} />
                </button>
              )}
              <button type="submit" aria-label="See results">
                <ArrowRight size={21} />
              </button>
            </form>
            <div className="fSamples">
              {samples.map((s) => (
                <button key={s} onClick={() => run({ ...empty, q: s })}>
                  {s}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
      <div className="fWrap fBody" ref={resultTop}>
        <div className="fSide">
          <div className="fFilterTitle">
            <SlidersHorizontal size={17} />
            Filters{' '}
            <button onClick={clear} disabled={!filtered}>
              Clear all
            </button>
          </div>
          <div className="fPicker">
            <select
              aria-label="Cause"
              value={f.cause}
              onChange={(e) => update({ cause: e.target.value })}
            >
              <option value="">All causes</option>
              {causes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
            <button className="fPill" aria-expanded={expanded} onClick={() => expand(!expanded)}>
              <SlidersHorizontal size={15} />
              Filters {f.how.length + f.who.length || ''}
              <ChevronDown size={15} />
            </button>
          </div>
          <div className={'fFacets' + (expanded ? ' expanded' : '')}>
            <Facet
              label="Approach"
              options={methods}
              value={f.how}
              update={(how) => update({ how })}
              hits={allMethods}
              keys={(o) => programs[o.id].how}
            />
            <Facet
              label="Who benefits"
              options={groups}
              value={f.who}
              update={(who) => update({ who })}
              hits={allGroups}
              keys={(o) => programs[o.id].who}
            />
            <div className="fApply">
              <button onClick={clear}>Clear all</button>
              <button
                className="fPill"
                onClick={() => {
                  expand(false)
                  resultTop.current?.scrollIntoView()
                }}
              >
                Show {hits.length} results
              </button>
            </div>
          </div>
        </div>
        <section className="fMain" aria-label="Search results">
          <div className="fHead">
            <h2 aria-live="polite">
              {hits.length} {hits.length === 1 ? 'organization' : 'organizations'}
            </h2>
            <button
              className="fPill"
              title="Save the current search and matches on this browser"
              disabled={!ready}
              onClick={() => {
                if (!tracking && !watches([track(f), ...watched])) return
                show('My list')
              }}
            >
              <Bookmark size={15} fill={tracking ? 'currentColor' : 'none'} />
              {tracking ? 'Tracking' : 'Track search'}
            </button>
          </div>
          <div className="fSort">
            <button onClick={() => show('How matches work')}>
              <CircleHelp size={15} />
              How matches work
            </button>
            <select
              value={alphabetic ? 'name' : 'fit'}
              onChange={(e) => sort(e.target.value === 'name')}
              aria-label="Sort results"
            >
              <option value="fit">{filtered ? 'Best match' : 'Discover'}</option>
              <option value="name">Name A–Z</option>
            </select>
          </div>
          {filtered && (
            <div className="fCriteria">
              <span>{describe(f)}</span>{' '}
              <button onClick={clear}>
                Clear all <X size={14} />
              </button>
            </div>
          )}
          {notice && !modal && <p role="alert">{notice}</p>}
          {!hits.length && (
            <div className="fEmpty">
              <Search size={27} />
              <h3>No matches in this directory</h3>
              <p>Try fewer words or a broader filter. Some programs and locations aren’t listed yet.</p>
              <button className="fPill" onClick={clear}>
                Show all organizations
              </button>
            </div>
          )}
          {ranked.slice(0, limit).map((hit) => (
            <Result
              key={hit.org.id}
              hit={hit}
              saved={inList(hit.org, saved)}
              save={() => favorite(hit.org)}
              selected={selected.includes(hit.org)}
              locked={selected.length >= 3 && !selected.includes(hit.org)}
              compare={() => compare(hit.org)}
              filtered={filtered}
            />
          ))}
          {limit < hits.length && (
            <button className="fPill fMore" onClick={() => more(limit + 8)}>
              Show more <ChevronDown size={16} />
            </button>
          )}
          <p className="fDisclaimer">
            Matches reflect your preferences. Check current programs and financial reports with each
            organization. Art previews are independent of the organizations listed.
          </p>
        </section>
      </div>
      {selected.length > 0 && (
        <div className="fTray">
          <div>
            {selected.map((org) => (
              <button aria-label={'Remove ' + org.name} key={org.id} onClick={() => compare(org)}>
                {org.name}
                <X size={14} />
              </button>
            ))}
          </div>
          <button onClick={() => choose([])}>Clear</button>
          <button
            className="fPill"
            disabled={selected.length < 2}
            onClick={() => show('Compare organizations')}
          >
            {selected.length === 1 ? 'Choose one more' : 'Compare ' + selected.length}
            <Columns2 size={16} />
          </button>
        </div>
      )}
      {modal && (
        <Dialog label={modal} close={() => show(null)} detail={modal === 'Compare organizations'}>
          <div className="fModal">
            <div className="fType">HappyWorld / Charity finder</div>
            <h2>{modal}</h2>
            {notice && <p role="alert">{notice}</p>}
            {modal === 'How matches work' ? (
              guides[modal]
            ) : modal === 'Compare organizations' ? (
              <Comparison chosen={selected} save={favorite} saved={saved} />
            ) : (
              <>
                <p>
                  Saved on this browser only. Tracked searches compare results when you reopen the
                  updated HappyWorld directory. There’s no live monitoring or payment tracking.
                </p>
                <h3>Tracked searches · {watched.length}</h3>
                {!watched.length && (
                  <p>
                    Choose “Track search” to save the words, filters and matching profiles on this
                    device.
                  </p>
                )}
                {watched.map((w, i) => {
                  const report = reports[i]
                  return (
                    <div className="fWatch" key={fingerprint(w.filters)}>
                      <button
                        aria-label={'Delete search ' + describe(w.filters)}
                        onClick={() => watches(watched.filter((x) => x !== w))}
                      >
                        <Trash2 size={17} />
                      </button>
                      <button onClick={() => run(w.filters)}>
                        {describe(w.filters)} <ArrowRight size={16} />
                      </button>
                      <p>
                        Since{' '}
                        {new Date(w.when).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}{' '}
                        · {report.count === 0 ? 'No directory changes' : report.count + ' changes'}
                      </p>
                      {report.count > 0 && (
                        <>
                          {report.added.length > 0 && <p>New matches — {report.added.join(', ')}</p>}
                          {report.updated.length > 0 && (
                            <p>Updated profiles — {report.updated.join(', ')}</p>
                          )}
                          {report.removed.length > 0 && (
                            <p>No longer matching — {report.removed.join(', ')}</p>
                          )}
                          <button
                            onClick={() =>
                              watches(watched.map((x) => (x === w ? track(w.filters) : x)))
                            }
                          >
                            Mark reviewed <Check size={16} />
                          </button>
                        </>
                      )}
                    </div>
                  )
                })}
                <h3>Saved organizations · {favorites.length}</h3>
                {!favorites.length && <p>Tap the heart on a result to keep it here.</p>}
                {favorites.map((org) => (
                  <div key={org.id} className="fFavorite">
                    <button onClick={() => run({ ...empty, q: org.name })}>
                      {org.name}
                      <ArrowRight size={16} />
                    </button>
                    <button
                      aria-label={'Compare saved ' + org.name}
                      disabled={selected.length === 3 && !selected.includes(org)}
                      aria-pressed={selected.includes(org)}
                      onClick={() => compare(org)}
                    >
                      <Columns2 size={15} />
                      {selected.includes(org) ? 'Selected' : 'Compare'}
                    </button>
                    <HeartButton org={org} on click={() => favorite(org)} />
                  </div>
                ))}
                {selected.length >= 2 && (
                  <button className="fPill fMore" onClick={() => show('Compare organizations')}>
                    Compare {selected.length}
                    <Columns2 size={16} />
                  </button>
                )}
              </>
            )}
          </div>
        </Dialog>
      )}
    </main>
  )
}
