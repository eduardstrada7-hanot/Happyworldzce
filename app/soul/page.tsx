'use client'
import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'
import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Download,
  Sparkle,
  Store,
  Sunrise,
} from 'lucide-react'
import { Logo } from '../../src/Logo'
import { Dialog } from '../../src/dialogs'
import { approvedPayLink, type Edition } from '../../src/causes'
import { easternDay, shiftDay, longDate, edition, printSvg, studioDraft } from '../../src/daily'
import { Breathe, Stretch } from './Practice'
import './soul.css'

// Publish only dates with approved artwork, named beneficiary and proceeds.
const releases: Partial<Record<string, Edition & { beneficiary: string }>> = {}

function Constellation() {
  const [turns, set] = useState(0)
  return (
    <button
      type="button"
      aria-label="Spin the HappyWorld logo"
      className="constellation"
      onClick={() => set((n) => n + 1)}
      style={{ '--turn': turns * 120 + 'deg' } as CSSProperties}
      onPointerMove={(e) => {
        const b = e.currentTarget.getBoundingClientRect()
        e.currentTarget.style.setProperty(
          '--tiltX',
          ((e.clientY - b.top) / b.height - 0.5) * -34 + 'deg',
        )
        e.currentTarget.style.setProperty(
          '--tiltY',
          ((e.clientX - b.left) / b.width - 0.5) * 34 + 'deg',
        )
      }}
      onPointerLeave={(e) => {
        e.currentTarget.style.removeProperty('--tiltX')
        e.currentTarget.style.removeProperty('--tiltY')
      }}
    >
      <i />
      <i />
      <i />
      <span>
        <Logo />
      </span>
      {turns > 0 && <b key={turns} />}
    </button>
  )
}

function EditionBook({ today, close }: { today: string; close: () => void }) {
  const last = shiftDay(today, -1)
  const [chosen, set] = useState('')
  const day = chosen || last
  const svg = printSvg(day)
  const url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
  const { description, tokenname } = edition(day)
  const item = releases[day]
  const checkout = item?.beneficiary.trim() && approvedPayLink(item)
  const draft = studioDraft(
    day,
    btoa(
      encodeURIComponent(svg).replace(/%([0-9a-f]{2})/gi, (_, b) =>
        String.fromCharCode(parseInt(b, 16)),
      ),
    ),
  )
  return (
    <Dialog label="Soul store" detail close={close}>
      <div className="editionBook">
        <img src={url} width="600" height="600" alt={description} />
        <div>
          <div className="sLabel">
            <Store size={16} /> Soul store
          </div>
          <h3>Daily editions</h3>
          <div className="sControls">
            <button
              className="sRound"
              disabled={day === '2000-01-01'}
              onClick={() => set(shiftDay(day, -1))}
              aria-label="Previous day"
            >
              <ChevronLeft />
            </button>
            <input
              type="date"
              value={day}
              min="2000-01-01"
              max={last}
              aria-label="Edition date"
              onChange={(e) => {
                const v = e.target.value
                if (e.target.validity.valid && v) set(v)
              }}
            />
            <button
              className="sRound"
              disabled={day === last}
              onClick={() => set(shiftDay(day, 1))}
              aria-label="Next day"
            >
              <ChevronRight />
            </button>
          </div>
          <blockquote aria-live="polite">“{description}”</blockquote>
          {checkout && item ? (
            <>
              <p>
                {item.beneficiary} · {item.proceeds} · Art by {item.artist}
              </p>
              <a className="sBtn" href={checkout} target="_blank" rel="noopener noreferrer">
                Collect on NMKR <ArrowUpRight size={16} />
              </a>
            </>
          ) : (
            <>
              <p>
                Preview only. Each day’s reflection becomes a print at midnight Eastern. NFT sales will
                open once a charity and its share are confirmed.
              </p>
              <details className="notes">
                <summary>Artwork and NFT draft</summary>
                <div>
                  <a href={url} download={tokenname + '.svg'}>
                    <Download size={14} /> SVG print
                  </a>
                  <a
                    href={
                      'data:application/json;charset=utf-8,' +
                      encodeURIComponent(JSON.stringify(draft, null, 2))
                    }
                    download={tokenname + '.json'}
                  >
                    <Download size={14} /> NMKR draft
                  </a>
                </div>
              </details>
            </>
          )}
        </div>
      </div>
    </Dialog>
  )
}

export default function Soul() {
  const [today, setDate] = useState('')
  const [store, open] = useState(false)
  const top = useRef<HTMLDivElement>(null)
  const close = useCallback(() => {
    open(false)
    if (location.hash === '#store') history.replaceState(null, '', location.pathname + location.search)
  }, [])
  useEffect(() => {
    const refresh = () => setDate(easternDay())
    const route = () => open(location.hash === '#store')
    const tilt = () =>
      top.current?.style.setProperty('--drift', Math.min(window.scrollY, innerHeight) * 0.21 + 'px')
    refresh()
    route()
    tilt()
    const id = setInterval(refresh, 1000)
    window.addEventListener('hashchange', route)
    window.addEventListener('scroll', tilt, { passive: true })
    document.addEventListener('visibilitychange', refresh)
    return () => {
      clearInterval(id)
      window.removeEventListener('hashchange', route)
      window.removeEventListener('scroll', tilt)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [])
  return (
    <main className="soul">
      <div className="sHero" id="soul" ref={top}>
        <div className="sLandscape">
          <div className="dawn" />
          <Constellation />
        </div>
        <header>
          <a className="brand" href="/" aria-label="HappyWorld home">
            <Logo small />
            HappyWorld
          </a>
          <nav aria-label="Main">
            <a href="/">Home</a>
            <a href="#soul" aria-current="page">
              Soul
            </a>
            <button onClick={() => open(true)}>Store</button>
          </nav>
        </header>
        <div className="sHeadline">
          <div className="sLabel">
            <Sparkle fill="currentColor" size={15} /> The school of the soul
          </div>
          <h1>
            Journey
            <br />
            <em>within.</em>
          </h1>
          <p>
            Explore Edwin John Dingle’s Mentalphysics through breath, mantra and the stillness of Yin
            yoga.
          </p>
          <a className="sBtn" href="#breathe">
            Begin practice <ArrowDown size={17} />
          </a>
        </div>
        <div className="sChapters">
          {['Breathe', 'Stretch', 'Reflect'].map((name, i) => (
            <a key={name} href={'#' + name.toLowerCase()}>
              <span>0{i + 1}</span>
              {['Breathwork', 'Yin yoga', 'Reflect'][i]}
            </a>
          ))}
          <a className="sScroll" href="#breathe" aria-label="Scroll to breathing practice">
            <ArrowDown size={17} />
          </a>
        </div>
      </div>
      <Breathe today={today} blocked={store} />
      <Stretch blocked={store} />
      <section className="reflection" id="reflect">
        <div className="sLabel">
          <Sunrise size={21} /> Daily reflection
        </div>
        {today && (
          <>
            <time dateTime={today}>{longDate(today)}</time>
            <blockquote>“{edition(today).description}”</blockquote>
          </>
        )}
        <div className="sAttribution">HappyWorld</div>
        <button className="sBtn" onClick={() => open(true)}>
          Explore the store <ArrowUpRight size={17} />
        </button>
        <p>Today’s artwork joins the preview at midnight Eastern.</p>
        <div className="sEnd">
          <a href="/" className="brand">
            <Logo small />
            HappyWorld
          </a>
          <a className="sNext" href="#soul">
            Back to top <ArrowUp size={16} />
          </a>
        </div>
      </section>
      {store && today && <EditionBook today={today} close={close} />}
    </main>
  )
}
