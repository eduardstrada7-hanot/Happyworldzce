'use client'
import { useEffect, useState, useRef, type CSSProperties } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  ChevronDown,
  Maximize2,
  Pause,
  Play,
  Shuffle,
  Sparkle,
  X,
} from 'lucide-react'
import { gallery, studioURL } from './submissions'
import { Logo } from './Logo'
import { causes, number } from './causes'
import { artURL, exhibition, homeURL, pageOptions, replaceOptions, shopURL, titles } from './catalog'
import { Dialog } from './dialogs'
import { Art } from './Print'
import { useBookmarks } from './useBookmarks'

const pad = (n: number) => String(n).padStart(3, '0')
export default function ArtRoom() {
  const [scrub, preview] = useState<number | null>(null)
  const [active, select] = useState(exhibition[0].key)
  const [filter, setFilter] = useState('')
  const [savedOnly, showSaved] = useState(false)
  const [origin, setOrigin] = useState('')
  const [ready, setReady] = useState(false)
  const [playing, play] = useState(false)
  const [large, expand] = useState(false)
  const { keys, toggle, notice } = useBookmarks()
  const touch = useRef<{ x: number; y: number } | null>(null)
  const wheel = useRef({ sum: 0, until: 0, last: 0 })
  const rail = useRef<HTMLDivElement>(null)
  const items = exhibition.filter(
    ({ org, key }) =>
      (!filter || causes[org.which].id === filter) && (!savedOnly || keys.includes(key)),
  )
  const index = Math.max(
    0,
    items.findIndex((p) => p.key === active),
  )
  const item = items[index]
  const { org, work, key } = item || exhibition[0]
  const which = org.which
  const cause = causes[which]
  const marked = keys.includes(key)
  const count = items.length
  const from = causes.findIndex((c) => c.id === origin)
  const fromStore = exhibition.find((p) => p.key === origin)
  const back =
    from >= 0
      ? shopURL(from)
      : fromStore
        ? shopURL(fromStore.org.which, fromStore.org.id) + '?art=' + fromStore.work
        : homeURL
  const options = new URLSearchParams()
  if (item) options.set('piece', key)
  if (filter) options.set('cause', filter)
  if (savedOnly) options.set('saved', '1')
  if (origin) options.set('from', origin)
  const state = options.toString()
  useEffect(() => {
    const start = pageOptions()
    select(start.get('piece') || '')
    const id = start.get('cause')
    if (causes.some((c) => c.id === id)) setFilter(id!)
    showSaved(start.get('saved') === '1')
    setOrigin(start.get('from') || '')
    setReady(true)
    window.scrollTo(0, 0)
  }, [])
  useEffect(() => {
    if (ready) replaceOptions(artURL, new URLSearchParams(state))
  }, [ready, state])
  useEffect(() => {
    if (count < 2) play(false)
    if (!count) expand(false)
    preview(null)
  }, [count])
  // Let the range thumb track gestures immediately. Redraw expensive prints
  // only after the visitor pauses at a position.
  const destination = scrub === null ? undefined : items[scrub]?.key
  useEffect(() => {
    if (!destination) return
    const t = window.setTimeout(() => {
      select(destination)
      preview(null)
    }, 110)
    return () => clearTimeout(t)
  }, [destination])
  const skip = (amount: number) => {
    if (count) select(items[(index + amount + count) % count].key)
  }
  function move(amount: number) {
    play(false)
    preview(null)
    skip(amount)
  }
  useEffect(() => {
    if (!playing || count < 2) return
    const next = window.setTimeout(() => skip(1), 6500)
    function hide() {
      if (document.hidden) play(false)
    }
    document.addEventListener('visibilitychange', hide)
    return () => {
      clearTimeout(next)
      document.removeEventListener('visibilitychange', hide)
    }
  }, [playing, key, state, count])
  useEffect(() => {
    const keydown = (event: KeyboardEvent) => {
      if (
        event.target instanceof HTMLInputElement ||
        event.target instanceof HTMLSelectElement ||
        event.altKey ||
        event.metaKey ||
        event.ctrlKey
      )
        return
      if (event.key === 'Escape' && !large) {
        location.assign(back)
        return
      }
      if (!count) return
      if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
        event.preventDefault()
        move(event.key === 'ArrowLeft' ? -1 : 1)
      }
    }
    window.addEventListener('keydown', keydown)
    return () => window.removeEventListener('keydown', keydown)
  })
  const gestures = {
    onTouchStart: (e: React.TouchEvent) => {
      if (e.target instanceof HTMLInputElement) {
        touch.current = null
        return
      }
      touch.current =
        e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null
    },
    onTouchEnd: (e: React.TouchEvent) => {
      if (!touch.current) return
      const dx = touch.current.x - e.changedTouches[0].clientX,
        dy = touch.current.y - e.changedTouches[0].clientY
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.4) move(Math.sign(dx))
      touch.current = null
    },
    onWheel: (e: React.WheelEvent) => {
      if (e.ctrlKey || count < 2) return
      const vertical = Math.abs(e.deltaY) > Math.abs(e.deltaX)
      if (vertical && document.documentElement.scrollHeight > innerHeight + 2) return
      const delta = (vertical ? e.deltaY : e.deltaX) * (e.deltaMode === 1 ? 18 : 1)
      const w = wheel.current,
        now = performance.now()
      if (now < w.until) return
      if (now - w.last > 200 || delta * w.sum < 0) w.sum = 0
      w.last = now
      w.sum += delta
      if (Math.abs(w.sum) > 48) {
        move(Math.sign(w.sum))
        w.until = now + 440
        w.sum = 0
      }
    },
  }
  function choose(id: string, saved: boolean) {
    play(false)
    preview(null)
    setFilter(id)
    showSaved(saved)
    select('')
  }
  const windowSize = Math.min(9, count)
  const first = Math.min(Math.max(0, index - 4), count - windowSize)
  useEffect(() => {
    const strip = rail.current,
      chosen = strip?.querySelector<HTMLElement>('[aria-current]')
    if (strip && chosen)
      strip.scrollLeft = chosen.offsetLeft - (strip.clientWidth - chosen.clientWidth) / 2
  }, [index, first, filter, savedOnly])
  const saveControl = (
    <button
      type="button"
      className="roomBtn"
      title={marked ? 'Remove saved artwork' : 'Save artwork'}
      aria-label={marked ? 'Remove saved artwork' : 'Save artwork'}
      aria-pressed={marked}
      onClick={() => toggle(key)}
    >
      <Bookmark fill={marked ? 'currentColor' : 'none'} />
    </button>
  )
  const prev = (
    <button
      className="roomBtn"
      aria-label="Previous artwork"
      disabled={count < 2}
      onClick={() => move(-1)}
    >
      <ArrowLeft />
    </button>
  )
  const next = (
    <button className="roomBtn" aria-label="Next artwork" disabled={count < 2} onClick={() => move(1)}>
      <ArrowRight />
    </button>
  )
  return (
    <main className="artRoom" style={{ '--glow': cause.hue } as CSSProperties}>
      <div className="roomLight" aria-hidden="true">
        <Art org={org} work={work} size={116} />
      </div>
      <div className="roomTop">
        <a href={homeURL} className="brand" aria-label="HappyWorld home">
          <Logo small />
          <span>HappyWorld</span>
        </a>
        <div className="roomCommunity">
          <div className="roomBrand">
            <Sparkle size={16} fill="currentColor" />
            Art Room
          </div>
          <a href={gallery('artists')}>Artists</a>
          <a href={gallery('new')}>New charities</a>
          <a href={studioURL}>
            Drop art <ArrowUpRight size={14} />
          </a>
        </div>
        <div className="roomTools">
          <button
            className="roomBtn roomSaved"
            aria-label="Saved artworks"
            aria-pressed={savedOnly}
            onClick={() => choose('', !savedOnly)}
          >
            <Bookmark fill={savedOnly ? 'currentColor' : 'none'} />
            <span>Saved</span>
            {keys.length}
          </button>
          <a href={back} className="roomBtn" aria-label="Close Art Room">
            <X />
          </a>
        </div>
      </div>
      {item ? (
        <section className="roomStage" {...gestures}>
          <div className="roomStory" key={key + '-title'}>
            <div className="roomOverline">
              <i />
              {cause.title}
            </div>
            <h1 className={org.series.length > 16 ? 'wide' : ''}>{org.series}</h1>
            <p>{org.name}</p>
            <a
              className="visitSeries"
              href={
                shopURL(which, org.id) +
                '?art=' +
                work +
                '&from=room' +
                (filter ? '&cause=' + filter : '') +
                (savedOnly ? '&saved=1' : '')
              }
            >
              View collection <ArrowUpRight size={18} />
            </a>
          </div>
          <div className="roomFrame">
            <button
              className="roomWork"
              aria-label="Enlarge artwork"
              onClick={() => {
                play(false)
                expand(true)
              }}
            >
              <Art crossfade org={org} work={work} size={1040} />
              <span>
                <Maximize2 size={18} />
              </span>
            </button>
            <div className="roomLine" aria-live="polite">
              <span>
                {pad((scrub ?? index) + 1)} <em>/ {pad(count)}</em>
              </span>
              {count > 1 && (
                <input
                  aria-label="Artwork position"
                  type="range"
                  min={1}
                  max={count}
                  value={(scrub ?? index) + 1}
                  style={{ '--percent': (100 * (scrub ?? index)) / (count - 1) + '%' } as CSSProperties}
                  onChange={(event) => {
                    play(false)
                    const n = Number(event.target.value) - 1
                    preview(n)
                  }}
                />
              )}
              <span>{scrub === null ? titles[which][work] : items[scrub]?.org.series}</span>
            </div>
          </div>
          <div className="roomSide">
            {saveControl}
            <button
              className="roomBtn"
              disabled={count < 2}
              aria-label="Surprise me"
              title="Surprise me"
              onClick={() => move(1 + Math.floor(Math.random() * (count - 1)))}
            >
              <Shuffle />
            </button>
            <button
              className="roomBtn"
              aria-label={playing ? 'Pause slideshow' : 'Play slideshow'}
              title={playing ? 'Pause slideshow' : 'Play slideshow'}
              disabled={count < 2}
              aria-pressed={playing}
              onClick={() => play(!playing)}
            >
              {playing ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}
            </button>
          </div>
        </section>
      ) : (
        <section className="emptyRoom">
          <Bookmark size={32} />
          <h1>{keys.length ? 'No saves for this cause' : 'Your saved art'}</h1>
          <p>
            {keys.length
              ? 'Try another cause or see everything you’ve saved.'
              : 'Use the bookmark on any artwork to keep it here on this device.'}
          </p>
          <button className="visitSeries" onClick={() => choose('', !!keys.length)}>
            {keys.length ? 'All saved artworks' : 'Explore artworks'} <ArrowRight size={18} />
          </button>
        </section>
      )}
      <section className="roomBottom">
        <label className="roomSelect">
          <span>{causes.find((c) => c.id === filter)?.title || 'All causes'}</span>
          <ChevronDown size={16} />
          <select
            aria-label="Filter artworks by cause"
            value={filter}
            onChange={(e) => choose(e.target.value, savedOnly)}
          >
            <option value="">All causes</option>
            {causes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>
        </label>
        {item && (
          <div className="film">
            {prev}
            <div className="filmArt" ref={rail}>
              {items.slice(first, first + windowSize).map((p) => (
                <button
                  key={p.key}
                  aria-current={p.key === key ? 'true' : undefined}
                  aria-label={'See ' + p.org.series + ' ' + number(p.work + 1)}
                  onClick={() => {
                    select(p.key)
                    play(false)
                  }}
                >
                  <Art org={p.org} work={p.work} size={108} />
                </button>
              ))}
            </div>
            {next}
          </div>
        )}
        <p className="roomCredit">
          HappyWorld art previews
          <br />
          Independent of the organizations
        </p>
      </section>
      {large && item && (
        <Dialog detail label={org.series} close={() => expand(false)}>
          <div className="fullArt" {...gestures}>
            <Art org={org} work={work} size={1320} />
            <div>
              {prev}
              <strong>{org.series}</strong>
              {saveControl}
              {next}
            </div>
            <span role="status" className="artNotice">
              {notice}
            </span>
          </div>
        </Dialog>
      )}
      <span role="status" className="artNotice">
        {notice}
      </span>
    </main>
  )
}
