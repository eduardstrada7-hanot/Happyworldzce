'use client'
import { Component, useState, useEffect, useCallback, type ReactNode } from 'react'
import { Logo } from '../src/Logo'
import dynamic from 'next/dynamic'
import {
  ArrowUpRight,
  ArrowLeft,
  ArrowRight,
  ArrowDown,
  ArrowUp,
  Droplet,
  HeartPulse,
  PawPrint,
  Baby,
  Compass,
  Wheat,
  BookOpen,
  House,
  Waves,
  Pause,
  Play,
  LayoutGrid,
  Aperture,
  Search,
} from 'lucide-react'
import { causes, first, last, lab, finale, end, number, stops, scenes, clamp } from '../src/causes'
import { Contact, Dialog, Directory, type Overlay } from '../src/dialogs'
import { findURL, artURL, shopURL, roster, imagePath } from '../src/catalog'
import { studioURL } from '../src/submissions'
import { useJourney } from '../src/useJourney'

const Stage = dynamic(() => import('../src/Stage'), { ssr: false })
const treeMarks = [
  { x: 21, y: 35, Icon: Droplet },
  { x: 50, y: 16, Icon: HeartPulse },
  { x: 74, y: 22, Icon: PawPrint },
  { x: 85, y: 34, Icon: Baby },
  { x: 33, y: 18, Icon: Compass },
  { x: 15, y: 43, Icon: Wheat },
  { x: 63, y: 63, Icon: BookOpen },
  { x: 41, y: 48, Icon: House },
  { x: 78, y: 40, Icon: Waves },
]
class Boundary extends Component<{ fail: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch(error: Error) {
    console.error('Using lightweight renderer', error)
    this.props.fail()
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}
function Spark() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 0C13.7 9 15 10.3 24 12 15 13.7 13.7 15 12 24 10.3 15 9 13.7 0 12 9 10.3 10.3 9 12 0Z" />
    </svg>
  )
}
export default function Home() {
  const [overlay, show] = useState<Overlay>(null)
  const [entering, enter] = useState<number | null>(null)
  const [saved, save] = useState<string[]>([])
  const { step, path, paused, simple, jump, toggle, fail, loaded, ready, rendered } = useJourney(
    overlay !== null || entering !== null,
  )
  const gallery = step >= first && step <= last
  const current = clamp(step - first, 0, causes.length - 1)
  const scene = gallery ? 2 : stops.indexOf(step)
  useEffect(() => {
    try {
      const ids = JSON.parse(localStorage.getItem('hw-saved') || '[]')
      if (Array.isArray(ids)) save(ids)
    } catch {}
  }, [])
  const open = useCallback((idx: number) => enter(idx), [])
  useEffect(() => {
    if (entering === null) return
    path.selected = entering
    const reset = () => {
      path.selected = -1
      enter(null)
    }
    const t = window.setTimeout(
      () => {
        if (gallery) history.replaceState(history.state, '', '#gallery/' + causes[current].id)
        window.location.assign(shopURL(entering))
      },
      paused ? 0 : 240,
    )
    window.addEventListener('pageshow', reset)
    return () => {
      window.clearTimeout(t)
      window.removeEventListener('pageshow', reset)
      path.selected = -1
    }
  }, [entering, path, paused, current, gallery])
  return (
    <main id="journey" style={{ height: 'calc(100dvh + ' + end * 72 + 'svh)' }}>
      <div
        className={
          'world ' +
          (simple !== false || !rendered ? 'lite ' : '') +
          (ready ? 'ready ' : '') +
          (overlay !== null ? 'blocked' : '')
        }
        data-scene={scene}
      >
        <div className="space" />
        <div className="aura" />
        <div className="sky" aria-hidden />
        <header>
          <button className="brand" onClick={() => jump(0)} aria-label="HappyWorld home">
            <Logo small />
            HappyWorld
          </button>
          <nav aria-label="Main">
            {[
              ['Home', 0],
              ['Explore', first],
              ['About', lab],
              ['Contact', end],
            ].map(([text, n], i) => (
              <button
                key={text}
                onClick={() => jump(Number(n))}
                aria-current={
                  (scene < 2 ? 0 : gallery ? 1 : step < end ? 2 : 3) === i ? 'page' : undefined
                }
              >
                {text}
              </button>
            ))}
            <a className="soulLink" href="/soul">
              Soul
            </a>
            <a href={findURL} className="openFind" aria-label="Find a charity">
              <Search size={15} />
              <span>Find a charity</span>
            </a>
          </nav>
        </header>
        <div className="home copy" inert={step > 1}>
          <div className="eyebrow kicker">
            <Spark /> Art for humanity
          </div>
          <h1>
            Collect art.
            <br />
            Change
            <br />
            <span>the world.</span>
          </h1>
          <div className="intro" inert={step !== 0}>
            <p>
              Meet 90 organizations across nine causes and explore the digital art inspired by their
              work.
            </p>
            <div className="homeActions">
              <button className="cta" onClick={() => jump(first)}>
                Explore causes <ArrowUpRight />
              </button>
              <a href={artURL} className="browseRoom">
                <span
                  aria-hidden="true"
                  style={
                    {
                      '--orbs': 'url(' + imagePath('/collections/worlds.webp') + ')',
                    } as React.CSSProperties
                  }
                >
                  <i />
                  <i />
                  <i />
                </span>
                Art Room
              </a>
            </div>
          </div>
        </div>
        <div className="mission" inert={step !== 1}>
          <div className="kicker">The giving tree</div>
          <p>
            Each branch leads to a cause. Find a nonprofit, give directly or collect a Cardano NFT when
            an edition opens.
          </p>
          <button className="textButton" onClick={() => jump(first)}>
            Enter the gallery <ArrowRight size={17} />
          </button>
        </div>
        <div className="fallback" aria-hidden="true">
          <div className="tree" />
          <div className="halo" />
        </div>
        {simple === false && (
          <Boundary fail={fail}>
            <Stage obscured={overlay !== null} path={path} open={open} loaded={loaded} fail={fail} />
          </Boundary>
        )}
        <div className="treeTargets" inert={step !== 0}>
          {causes.map((cause, n) => {
            const { x, y, Icon } = treeMarks[n]
            return (
              <button
                key={cause.id}
                style={{ left: x + '%', top: y + '%', animationDelay: n * -0.35 + 's' }}
                onClick={() => open(n)}
                aria-label={'Explore ' + cause.title}
                className={'node' + (x < 28 ? ' alignLeft' : x > 72 ? ' alignRight' : '')}
              >
                <Icon />
                <span>
                  {cause.title} <ArrowUpRight size={13} />
                </span>
              </button>
            )
          })}
        </div>
        <div className="gallery" inert={!gallery}>
          <div className="galleryLabel kicker">
            <Spark /> Cause gallery
          </div>
          <button
            onClick={() => open(current)}
            aria-label={'View ' + causes[current].title}
            className="panelFallback"
            style={{ backgroundImage: 'url(/art/' + current + '.webp)' }}
          >
            {causes[current].title}
          </button>
          <div className="galleryControls">
            <button
              className="circle"
              aria-label="Previous cause"
              onClick={() => jump(step === first ? last : step - 1)}
            >
              <ArrowLeft size={20} />
            </button>
            <button
              className="galleryDetail"
              aria-label={'View ' + causes[current].title + ' organizations'}
              onClick={() => open(current)}
              aria-live="polite"
            >
              <span className="kicker">
                {number(current + 1)} / {number(causes.length)}
              </span>
              <span>
                View {roster[current].length} organizations <ArrowUpRight size={16} />
              </span>
            </button>
            <button
              className="circle"
              aria-label="Next cause"
              onClick={() => jump(step === last ? first : step + 1)}
            >
              <ArrowRight size={20} />
            </button>
          </div>
        </div>
        <section className="lab copy" inert={step !== lab}>
          <div className="eyebrow kicker">
            <Aperture size={16} /> The digital lab
          </div>
          <h2>
            How it
            <br />
            <span>works.</span>
          </h2>
          <p>
            We connect nonprofits with artists. Bring your own artwork or create a collection with
            HappyWorld in{' '}
            <a href="https://studio.nmkr.io/" target="_blank" rel="noopener noreferrer">
              NMKR Studio
            </a>
            .
          </p>
          <p>
            Artists can nominate a charity by website. After approval, a purchase will trigger minting
            on Cardano.
          </p>
          <button className="cta" onClick={() => window.location.assign(studioURL)}>
            Start a collection <ArrowUpRight />
          </button>
        </section>
        <section className="emblem" inert={step !== finale}>
          <div className="kicker">Art for humanity</div>
          <h2>One shared world.</h2>
        </section>
        <section className="contact copy" inert={step !== end}>
          <div className="eyebrow kicker">
            <Spark /> Nonprofits & artists
          </div>
          <h2>
            Let’s grow
            <br />
            <span>together.</span>
          </h2>
          <p>Bring your cause to HappyWorld or lend your art to a nonprofit’s next collection.</p>
          <button className="cta" onClick={() => show('contact')}>
            Get in touch <ArrowUpRight />
          </button>
        </section>
        <aside className="rail" aria-label="Chapters">
          {stops.map((s, i) => (
            <button
              className="stepDot"
              aria-current={scene === i ? 'step' : undefined}
              title={scenes[i]}
              aria-label={scenes[i] + ' chapter'}
              key={s}
              onClick={() => jump(s)}
            />
          ))}
        </aside>
        <footer>
          <button onClick={() => show('index')} className="indexBtn">
            <LayoutGrid size={18} strokeWidth={1.55} />
            All causes
          </button>
          {!gallery && (
            <button className="next kicker" onClick={() => jump(step === end ? 0 : step + 1)}>
              {step === end ? <ArrowUp /> : <ArrowDown />}
              {step === end ? 'Back to top' : 'Scroll to explore'}
            </button>
          )}
          <button
            className="motion"
            aria-label={paused ? 'Enable motion' : 'Pause motion'}
            onClick={toggle}
          >
            <span>{paused ? 'Motion off' : 'Motion on'}</span>
            <span className="circle">
              {paused ? (
                <Play size={13} fill="currentColor" />
              ) : (
                <Pause fill="currentColor" size={13} />
              )}
            </span>
          </button>
        </footer>
        <div id="cursor" />
      </div>
      {!ready && (
        <div className="loading" aria-label="Loading HappyWorld">
          <div>
            <Logo />
          </div>
          <span className="kicker">HappyWorld</span>
        </div>
      )}
      {overlay !== null && (
        <Dialog
          key={overlay}
          label={overlay === 'index' ? 'Cause directory' : 'Contact HappyWorld'}
          close={() => show(null)}
          detail={false}
        >
          {overlay === 'index' ? <Directory saved={saved} /> : <Contact />}
        </Dialog>
      )}
    </main>
  )
}
