'use client'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Heart,
  Bookmark,
  Images,
  Search,
  Layers3,
} from 'lucide-react'
import { CommunityShelf } from './Community'
import { Logo } from './Logo'
import { Dialog } from './dialogs'
import { causes, number, approvedPayLink } from './causes'
import {
  artURL,
  findURL,
  artKey,
  coverWork,
  pageOptions,
  replaceOptions,
  backURL,
  imagePath,
  intros,
  matches,
  offline,
  roster,
  shopURL,
  titles,
  releases,
  type Organization,
} from './catalog'
import { Art } from './Print'
import { useBookmarks } from './useBookmarks'

const external = { target: '_blank', rel: 'noopener noreferrer' }
function home() {
  return offline ? '#home' : '/'
}
function readSaved() {
  try {
    const ids = JSON.parse(localStorage.getItem('hw-saved') || '[]')
    return Array.isArray(ids) ? ids.filter((id): id is string => typeof id === 'string') : []
  } catch {
    return []
  }
}
function Patrons({ which }: { which: number }) {
  const cause = causes[which]
  const [query, search] = useState('')
  const results = roster[which].filter((org) => matches(org, query))
  return (
    <>
      <section className="causeHead">
        <div
          className="headArt"
          style={{ backgroundImage: 'url(' + imagePath('/art/' + which + '.webp') + ')' }}
        />
        <div className="shelfLabel">
          <i />
          {'Cause ' + number(which + 1) + ' / 09'}
        </div>
        <h1>{cause.title}</h1>
        <p>{intros[which]}</p>
        <a className="findEntry" href={findURL + '?cause=' + cause.id}>
          <Search size={16} />
          Compare organizations <ArrowRight size={16} />
        </a>
        <div className="shelfSwitcher">
          {[-1, 1].map((step) => (
            <a
              href={shopURL((which + step + causes.length) % causes.length)}
              key={step}
              aria-label={step === -1 ? 'Previous cause' : 'Next cause'}
              className="shelfCircle"
            >
              {step === -1 ? <ArrowLeft /> : <ArrowRight />}
            </a>
          ))}
        </div>
      </section>
      <section className="shopList">
        <div className="listBar">
          <h2>
            Organizations <sup aria-live="polite">{number(results.length)}</sup>
          </h2>
          <label>
            <Search size={18} />
            <input
              type="search"
              value={query}
              aria-label="Search organizations"
              placeholder="Search organizations"
              onChange={(e) => search(e.target.value)}
            />
          </label>
        </div>
        <div className="orgList">
          {results.map((org) => (
            <a key={org.id} className="orgLine" href={shopURL(which, org.id)}>
              <div className="orgThumb">
                <Art org={org} work={coverWork(org)} size={124} />
              </div>
              <div className="orgMeta">
                <strong>{org.name}</strong>
                <span>{org.focus}</span>
              </div>
              <span className="orgView">View collection</span>
              <ArrowUpRight size={20} />
            </a>
          ))}
        </div>
        {!results.length && (
          <div className="noResults">
            <p>No matches in {cause.title}.</p>
            <button onClick={() => search('')}>Show all ten organizations</button>
          </div>
        )}
        <CommunityShelf category id={cause.id} />
        <p className="shelfNote">
          These independent listings feature HappyWorld concept art. No partnership or NFT sale is
          implied.
        </p>
      </section>
    </>
  )
}
function Storefront({ org, roomLink }: { org: Organization; roomLink: (url: string) => void }) {
  const [saved, save] = useState(false)
  const [work, set] = useState(coverWork(org))
  const { keys, toggle, notice } = useBookmarks()
  const id = artKey(org, work)
  const marked = keys.includes(id)
  const [source, setSource] = useState<string | null>(null)
  useEffect(() => {
    const params = pageOptions()
    const n = params.get('art')
    if (n !== null && /^[012]$/.test(n)) set(Number(n))
    setSource(params.toString())
  }, [org])
  useEffect(() => {
    if (source === null) return
    const opts = new URLSearchParams(source)
    if (work === coverWork(org) && !opts.has('from')) opts.delete('art')
    else opts.set('art', String(work))
    replaceOptions(shopURL(org.which, org.id), opts)
    const room = new URLSearchParams({ piece: id })
    if (opts.get('from') === 'room') {
      if (opts.get('saved') === '1' && marked) room.set('saved', '1')
      if (opts.get('cause') === causes[org.which].id) room.set('cause', causes[org.which].id)
    } else room.set('from', id)
    roomLink(artURL + '?' + room)
  }, [source, work, org, roomLink, id, marked])
  const [view, expand] = useState(false)
  const { which, position } = org
  const cause = causes[which]
  const title = titles[which][work]
  const release = releases[org.id + '-' + work]
  const checkout = release?.image && approvedPayLink(release)
  const touch = useRef<{ x: number; y: number } | null>(null)
  const wasSwipe = useRef(false)
  useEffect(() => {
    const ids = readSaved()
    save(ids.includes(org.id) || (position === 0 && ids.includes(cause.id)))
  }, [org, position, cause.id])
  function favorite() {
    const ids = readSaved().filter((id) => id !== org.id && (position !== 0 || id !== cause.id))
    if (!saved) ids.push(org.id)
    try {
      localStorage.setItem('hw-saved', JSON.stringify(ids))
      save(!saved)
    } catch {
      window.alert('Please allow local storage to save organizations on this device.')
    }
  }
  function turn(d: number) {
    set((n) => (n + d + 3) % 3)
  }
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return
      if (e.key === 'ArrowLeft') turn(-1)
      if (e.key === 'ArrowRight') turn(1)
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [])
  const gestures = {
    onTouchStart: (e: React.TouchEvent) => {
      const t = e.touches[0]
      wasSwipe.current = false
      touch.current = { x: t.clientX, y: t.clientY }
    },
    onTouchEnd: (e: React.TouchEvent) => {
      if (!touch.current) return
      const t = e.changedTouches[0],
        dx = t.clientX - touch.current.x,
        dy = t.clientY - touch.current.y
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        turn(-Math.sign(dx))
        wasSwipe.current = true
      }
      touch.current = null
    },
  }
  const pin = (
    <button
      className="savePrint"
      title={marked ? 'Remove saved artwork' : 'Save artwork'}
      aria-label={marked ? 'Remove saved artwork' : 'Save artwork'}
      aria-pressed={marked}
      onClick={() => toggle(id)}
    >
      <Bookmark size={18} fill={marked ? 'currentColor' : 'none'} />
    </button>
  )
  const controls = (
    <div className="artControls">
      <button className="shelfCircle" aria-label="Previous artwork" onClick={() => turn(-1)}>
        <ChevronLeft />
      </button>
      <div aria-live="polite">
        <strong>{title}</strong>
        <span>{number(work + 1)} / 03</span>
      </div>
      <button className="shelfCircle" aria-label="Next artwork" onClick={() => turn(1)}>
        <ChevronRight />
      </button>
    </div>
  )
  return (
    <>
      <section className="orgStore">
        <div className="storeIntro">
          <a className="shelfLabel" href={shopURL(which)}>
            <i />
            {cause.title}
            <ArrowUpRight size={15} />
          </a>
          <h1 className={org.name.length > 26 ? 'longTitle' : ''}>{org.name}</h1>
          <p>{org.mission}</p>
          <div className="storeActions">
            <a className="siteBtn" {...external} href={org.website}>
              Official website <ArrowUpRight size={17} />
            </a>
            <button
              className="shelfCircle"
              aria-label={saved ? 'Remove from saved' : 'Save organization'}
              onClick={favorite}
              aria-pressed={saved}
            >
              <Heart fill={saved ? 'currentColor' : 'none'} />
            </button>
            {org.name === cause.org && cause.donate !== org.website && (
              <a {...external} className="orgDonate" href={cause.donate}>
                Donate directly <ArrowUpRight size={15} />
              </a>
            )}
          </div>
        </div>
        <div className="artMain">
          <button
            className="largePrint"
            aria-label={'Enlarge ' + title}
            {...gestures}
            onMouseMove={(e) => {
              const box = e.currentTarget.getBoundingClientRect()
              const x = (e.clientX - box.left) / box.width - 0.5,
                y = (e.clientY - box.top) / box.height - 0.5
              e.currentTarget.style.transform =
                'perspective(1300px) rotateX(' + -y * 7 + 'deg) rotateY(' + x * 7 + 'deg)'
              e.currentTarget.style.setProperty('--shine', (x + 0.5) * 100 + '%')
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = ''
            }}
            onClick={() => {
              if (!wasSwipe.current) expand(true)
              wasSwipe.current = false
            }}
          >
            <div key={work} className="artFace">
              <Art org={org} work={work} size={940} />
            </div>
            <span>
              <Maximize2 size={18} />
            </span>
          </button>
          {pin}
          <span role="status" className="artNotice">
            {notice}
          </span>
          {controls}
        </div>
        <div className="storeShelf">
          <div className="shelfLabel">
            <Layers3 size={16} />
            HappyWorld collection
          </div>
          <h2>{org.series}</h2>
          <div className="workStrip">
            {titles[which].map((name, n) => (
              <button
                key={name}
                aria-pressed={n === work}
                onClick={() => set(n)}
                aria-label={'Show ' + name}
              >
                <Art org={org} work={n} size={180} />
              </button>
            ))}
          </div>
          {checkout && release ? (
            <div className="shelfNote">
              {release.artist} · {release.proceeds}
              <br />
              <a className="siteBtn" {...external} href={checkout}>
                Collect on NMKR <ArrowUpRight size={15} />
              </a>
            </div>
          ) : (
            <p className="shelfNote">
              Independent HappyWorld artwork previews. No affiliation is implied. NFTs are not for sale.
              To give directly, visit the organization’s website.
            </p>
          )}
        </div>
      </section>
      <CommunityShelf id={org.id} />
      <div className="storeFoot">
        <a href={shopURL(which)}>
          <ArrowLeft size={16} /> All {cause.title} organizations
        </a>
        <a href={shopURL(which, roster[which][(position + 1) % 10].id)}>
          Next organization <ArrowRight size={16} />
        </a>
      </div>
      {view && (
        <Dialog label={org.series} close={() => expand(false)} detail={false}>
          <div className="artViewer" {...gestures}>
            <Art org={org} work={work} size={1200} />
            {pin}
            <span role="status" className="artNotice">
              {notice}
            </span>
            {controls}
          </div>
        </Dialog>
      )}
    </>
  )
}
export default function Shop({ which, org }: { which: number; org?: Organization }) {
  const cause = causes[which]
  const back = org ? shopURL(which) : backURL(which)
  const [room, setRoom] = useState('')
  const categoryArt = artURL + '?cause=' + cause.id + '&from=' + cause.id
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (
        e.key !== 'Escape' ||
        document.querySelector('dialog[open]') ||
        e.target instanceof HTMLInputElement
      )
        return
      window.location.assign(back)
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [back])
  return (
    <main
      className={'shop ' + (org ? 'storefront' : 'causePage')}
      style={{ '--accent': cause.hue } as CSSProperties}
    >
      <div className="shelfTop">
        <a href={home()} className="brand" aria-label="HappyWorld home">
          <Logo small />
          HappyWorld
        </a>
        <a className="toRoom" href={org ? room || artURL : categoryArt} aria-label="Art Room">
          <Images size={17} />
          <span>Art Room</span>
        </a>
        <a className="shelfBack" href={back}>
          <ArrowLeft size={17} />
          {org ? cause.title : 'Back to gallery'}
        </a>
      </div>
      {org ? <Storefront org={org} roomLink={setRoom} /> : <Patrons which={which} />}
    </main>
  )
}
