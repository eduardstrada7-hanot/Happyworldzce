'use client'
import { Component, useState, useEffect, useCallback, type ReactNode } from 'react'
import dynamic from 'next/dynamic'
import {
  ArrowUpRight,
  ArrowLeft,
  ArrowRight,
  ArrowDown,
  ArrowUp,
  Plus,
  Pause,
  Play,
  LayoutGrid,
  Aperture,
} from 'lucide-react'
import { causes, first, last, lab, finale, end, number, stops, scenes, clamp } from '../src/causes'
import { Contact, Detail, Dialog, Directory, type Overlay } from '../src/dialogs'
import { useJourney } from '../src/useJourney'

const Stage = dynamic(() => import('../src/Stage'), { ssr: false })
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
function Logo() {
  return (
    <svg
      viewBox="0 0 44 44"
      width="42"
      height="42"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
    >
      <g transform="rotate(-20 22 22)">
        <circle cx="22" cy="22" r="19.5" />
        <ellipse cx="22" cy="22" rx="10" ry="19.5" />
        <path d="M2.5 22h39M6.7 10Q22 19 37.3 10M6.7 34Q22 25 37.3 34" />
      </g>
    </svg>
  )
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
  const [fromIndex, from] = useState(false)
  const [saved, save] = useState<string[]>([])
  const { step, path, paused, simple, jump, toggle, fail, loaded, ready, rendered } = useJourney(
    overlay !== null,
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
  const open = useCallback(
    (idx: number) => {
      from(false)
      path.selected = idx
      show(idx)
    },
    [path],
  )
  const close = () => {
    path.selected = -1
    show(null)
  }
  const toggleSave = (id: string) => {
    const value = saved.includes(id) ? saved.filter((v) => v !== id) : [...saved, id]
    save(value)
    try {
      localStorage.setItem('hw-saved', JSON.stringify(value))
    } catch {}
  }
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
            <Logo />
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
            <p>Discover digital art on Cardano and support humanitarian causes around the world.</p>
            <button className="cta" onClick={() => jump(first)}>
              Explore causes <ArrowUpRight />
            </button>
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
            <Stage path={path} open={open} loaded={loaded} fail={fail} />
          </Boundary>
        )}
        <div className="treeTargets" inert={step !== 0}>
          {[
            [0, 21, 35],
            [2, 74, 22],
            [6, 63, 63],
          ].map(([n, x, y]) => (
            <button
              key={n}
              style={{ left: x + '%', top: y + '%' }}
              onClick={() => open(n)}
              aria-label={'Explore ' + causes[n].title}
              className="node"
            >
              <Plus size={15} />
              <span>{causes[n].title}</span>
            </button>
          ))}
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
            <button className="galleryDetail" onClick={() => open(current)} aria-live="polite">
              <span className="kicker">
                {number(current + 1)} / {number(causes.length)}
              </span>
              <span>
                {causes[current].org} <ArrowUpRight size={16} />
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
            Collectors use NMKR Pay to receive art in a Cardano wallet. Each live edition explains how
            the proceeds support the cause.
          </p>
          <button className="cta" onClick={() => show('contact')}>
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
              {paused ? <Play size={13} fill="currentColor" /> : <Pause fill="currentColor" size={13} />}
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
          label={
            typeof overlay === 'number'
              ? causes[overlay].org
              : overlay === 'index'
                ? 'Cause directory'
                : 'Contact HappyWorld'
          }
          close={close}
          detail={typeof overlay === 'number'}
        >
          {overlay === 'index' ? (
            <Directory
              choose={(n) => {
                from(true)
                show(n)
              }}
              saved={saved}
            />
          ) : overlay === 'contact' ? (
            <Contact />
          ) : (
            <Detail
              idx={overlay}
              fromIndex={fromIndex}
              back={() => show('index')}
              saved={saved.includes(causes[overlay].id)}
              toggle={() => toggleSave(causes[overlay].id)}
            />
          )}
        </Dialog>
      )}
    </main>
  )
}
