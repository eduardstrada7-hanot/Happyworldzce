'use client'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import {
  ArrowLeft,
  ArrowUpRight,
  ImagePlus,
  Plus,
  Trash2,
  CheckCircle2,
  UploadCloud,
} from 'lucide-react'
import { causes } from './causes'
import { artURL, homeURL, pageOptions, roster, imagePath } from './catalog'
import { Logo } from './Logo'
import { Dialog } from './dialogs'
import {
  gallery,
  orgPage,
  checkFile,
  formats,
  studioURL,
  proposal,
  type Work,
  type Album,
} from './submissions'
import { useAlbum } from './album'

type Session = ReturnType<typeof useAlbum>
function Account({ session, album }: { session: Session; album: Album }) {
  const [login, signIn] = useState(false)
  return (
    <form
      className="createProfile"
      onSubmit={(e) => {
        e.preventDefault()
        session.send(login ? 'login' : 'register', new FormData(e.currentTarget))
      }}
    >
      <div className="stEyebrow">
        {album.local ? 'Local artist profile' : login ? 'Artist sign in' : 'Artist registration'}
      </div>
      <h2>{login ? 'Welcome back.' : 'Choose your name.'}</h2>
      <p>
        {album.local
          ? 'Your profile and artwork stay in this browser. Anyone using this browser can switch profiles.'
          : 'This public handle appears with each artwork. Choose a unique passphrase. Never enter a wallet recovery phrase.'}
      </p>
      <label>
        Artist handle
        <input
          name="artist"
          required
          autoComplete={album.local ? 'off' : 'username'}
          minLength={3}
          maxLength={30}
          placeholder="your_artist_name"
        />
      </label>
      {!album.local && (
        <label>
          Passphrase
          <input
            type="password"
            name="password"
            autoComplete={login ? 'current-password' : 'new-password'}
            required
            minLength={12}
            maxLength={128}
            placeholder="At least 12 characters"
          />
        </label>
      )}
      <button className="stPrimary" disabled={session.busy}>
        {album.local ? 'Create local profile' : login ? 'Sign in' : 'Create artist account'}
        <ArrowUpRight size={18} />
      </button>
      {!album.local && (
        <button
          className="stText"
          type="button"
          onClick={() => {
            session.report('')
            signIn(!login)
          }}
        >
          {login ? 'Create a new account' : 'Already registered? Sign in'}
        </button>
      )}
    </form>
  )
}
function GalleryGrid({ works }: { works: Work[] }) {
  const [active, select] = useState<Work | null>(null)
  return (
    <>
      <div className="stGrid">
        {works.map((w) => (
          <article key={w.id}>
            <button className="stArt" aria-label={'Open ' + w.title} onClick={() => select(w)}>
              <img src={w.image} loading="lazy" alt={w.title} />
            </button>
            <h3>{w.title}</h3>
            <a className="stBy" href={gallery('artists', w.artist)}>
              @{w.artist}
            </a>
            <a href={orgPage(w.org)} className="stOrg">
              {w.org.name} <ArrowUpRight size={14} />
            </a>
          </article>
        ))}
      </div>
      {active && (
        <Dialog detail label={active.title} close={() => select(null)}>
          <div className="stDetail">
            <img src={active.image} alt={active.title} />
            <div>
              <div className="stEyebrow">Artist proposal</div>
              <h2>{active.title}</h2>
              <a className="stBy" href={gallery('artists', active.artist)}>
                @{active.artist}
              </a>
              <p>{active.story}</p>
              <a className="stOrg" href={orgPage(active.org)}>
                {active.org.name} <ArrowUpRight size={16} />
              </a>
              <p>
                Proposed price {active.price} ADA · {active.share}% of net proceeds for the charity.
              </p>
              <p>
                Awaiting review. No partnership or sale has been confirmed. Minting follows a completed
                purchase.
              </p>
            </div>
          </div>
        </Dialog>
      )}
    </>
  )
}
export function CommunityShelf({ id, category = false }: { id: string; category?: boolean }) {
  const { data } = useAlbum()
  const works =
    data?.works.filter((w) => (category ? causes[w.org.which].id === id : w.org.id === id)) || []
  if (!works.length) return null
  return (
    <section className="stCommunity stShelf">
      <div className="stEyebrow">Art Room · {data?.local ? 'This browser' : 'Community'}</div>
      <h2>Artist submissions</h2>
      <p>Proposed beneficiaries are awaiting review. No sales or partnerships are implied.</p>
      <GalleryGrid works={works} />
    </section>
  )
}
function nominations(works: Work[]) {
  return new Map(works.filter((w) => w.org.id.startsWith('site-')).map((w) => [w.org.id, w.org]))
}
function Drop({ album, session }: { album: Album; session: Session }) {
  const [file, setFile] = useState<File | null>(null)
  const [photo, setPhoto] = useState('')
  const [site, addSite] = useState(false)
  const [selected, select] = useState('')
  const suggested = nominations(album.works)
  const [saved, done] = useState<Work | null>(null)
  const [artistTitle, title] = useState('')
  const [hover, setHover] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const [loading, read] = useState(false)
  const preview = useRef(0)
  useEffect(() => {
    if (!file) {
      setPhoto('')
      return
    }
    const src = URL.createObjectURL(file)
    setPhoto(src)
    return () => URL.revokeObjectURL(src)
  }, [file])
  async function pick(value?: File) {
    if (!value) return
    const n = ++preview.current
    read(true)
    session.report('')
    try {
      checkFile(value)
      const bmp = await createImageBitmap(value)
      const count = bmp.width * bmp.height
      bmp.close()
      if (count > 24000000) throw Error()
      if (preview.current === n) setFile(value)
    } catch {
      if (preview.current === n) {
        setFile(null)
        session.report('Use a valid PNG, JPEG or WebP up to 4 MB and 24 megapixels.')
      }
    } finally {
      if (preview.current === n) read(false)
    }
  }
  async function publish(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!file) {
      session.report('Drop your finished artwork first.')
      return
    }
    const f = new FormData(e.currentTarget)
    f.set('art', file)
    const nomination = !site && suggested.get(selected)
    if (nomination) {
      f.set('organization', 'site')
      f.set('website', nomination.website)
      f.set('cause', causes[nomination.which].id)
      f.set('name', nomination.name)
    }
    try {
      proposal(f)
    } catch (err) {
      session.report((err as Error).message)
      return
    }
    const updated = await session.send('publish', f)
    if (updated) {
      done(updated.works.find((w) => w.artist === updated.artist)!)
      window.scrollTo(0, 0)
    }
  }
  const reset = () => {
    setFile(null)
    title('')
    done(null)
    session.report('')
  }
  const mine = album.works.filter((w) => w.artist === album.artist)
  return (
    <>
      <div className="stSplit">
        <div className="stFrame">
          {album.artist && !saved ? (
            <>
              <button
                className={'stDrop' + (hover ? ' dragging' : '')}
                type="button"
                disabled={loading || session.busy}
                onClick={() => input.current?.click()}
                onDragOver={(e) => {
                  e.preventDefault()
                  setHover(true)
                }}
                onDragLeave={() => setHover(false)}
                onDrop={(e) => {
                  e.preventDefault()
                  setHover(false)
                  if (!session.busy) pick(e.dataTransfer.files[0])
                }}
              >
                {photo ? (
                  <img alt="Artwork preview" src={photo} />
                ) : (
                  <>
                    <UploadCloud size={50} strokeWidth={1.25} />
                    <strong>{loading ? 'Reading artwork…' : 'Drop your artwork'}</strong>
                    <span>Browse PNG, JPEG or WebP · up to 4 MB</span>
                  </>
                )}
              </button>
              <input
                ref={input}
                hidden
                type="file"
                aria-label="Choose artwork"
                accept={formats.join(',')}
                onChange={(e) => {
                  pick(e.target.files?.[0])
                  e.target.value = ''
                }}
              />
              <div className="stCaption">
                {artistTitle || 'Untitled'}
                {photo && (
                  <button type="button" onClick={() => input.current?.click()}>
                    Replace image
                  </button>
                )}
              </div>
            </>
          ) : saved ? (
            <img className="stPoster" alt={saved.title} src={saved.image} />
          ) : (
            <div
              className="stWelcome"
              style={{ backgroundImage: 'url(' + imagePath('/art/8.webp') + ')' }}
            >
              <span>01 &nbsp; / &nbsp; 03</span>
              <h1>
                Art for
                <br />a cause.
              </h1>
              <p>Share your work. Choose a charity. Help collectors discover both.</p>
            </div>
          )}
        </div>
        <div className="stForm">
          {!album.artist ? (
            <Account album={album} session={session} />
          ) : saved ? (
            <div className="stDone">
              <CheckCircle2 size={34} />
              <h2>{album.local ? 'Saved on this device.' : 'Preview published.'}</h2>
              <p>
                {saved.title} now appears in your artist gallery and on the page for {saved.org.name}.{' '}
                {album.local ? 'This is a local preview. ' : ''}Nothing has been minted.
              </p>
              <a className="stPrimary" href={orgPage(saved.org)}>
                See charity page <ArrowUpRight size={16} />
              </a>
              <a className="stText" href={gallery('artists', saved.artist)}>
                See my gallery <ArrowUpRight size={16} />
              </a>
              <button className="stText" onClick={reset}>
                Add another work <Plus size={16} />
              </button>
            </div>
          ) : (
            <form onSubmit={publish}>
              <div className="stEyebrow">Artist studio · @{album.artist}</div>
              <h2>Tell the story.</h2>
              <label>
                Artwork title
                <input
                  name="title"
                  required
                  maxLength={70}
                  value={artistTitle}
                  onChange={(e) => title(e.target.value)}
                  placeholder="Name this piece"
                />
              </label>
              <label>
                Why this cause?{' '}
                <textarea
                  rows={2}
                  name="story"
                  maxLength={420}
                  placeholder="What inspired your artwork?"
                />
              </label>
              <label>
                Beneficiary
                <select
                  name="organization"
                  required
                  value={site ? 'site' : selected}
                  onChange={(e) => {
                    const val = e.target.value
                    addSite(val === 'site')
                    if (val !== 'site') select(val)
                  }}
                >
                  <option value="">Choose from 90 organizations</option>
                  <option value="site">+ Add a charity by website</option>
                  {suggested.size > 0 && (
                    <optgroup label="New charities · Unverified">
                      {[...suggested.values()].map((o) => (
                        <option key={o.id} value={o.id}>
                          {o.name} · {new URL(o.website).hostname}
                        </option>
                      ))}
                    </optgroup>
                  )}
                  {roster.map((list, i) => (
                    <optgroup key={i} label={causes[i].title}>
                      {list.map((o) => (
                        <option value={o.id} key={o.id}>
                          {o.name}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </label>
              <button type="button" className="stInline" onClick={() => addSite(!site)}>
                {site ? 'Use the directory' : '+ Add a charity by website'}
              </button>
              {site && (
                <div className="stNew">
                  <label>
                    Charity website
                    <input
                      name="website"
                      type="text"
                      inputMode="url"
                      required
                      placeholder="example.org"
                      maxLength={255}
                    />
                  </label>
                  <label>
                    Charity name (optional)
                    <input name="name" maxLength={80} placeholder="Defaults to its domain" />
                  </label>
                  <label>
                    Cause
                    <select name="cause" required defaultValue="">
                      <option value="">Choose a cause</option>
                      {causes.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.title}
                        </option>
                      ))}
                    </select>
                  </label>
                  <p>
                    We match the website to existing listings first. A new domain creates an unverified
                    charity page with your artwork.
                  </p>
                </div>
              )}
              <div className="stTerms">
                <label>
                  Proposed price · ADA
                  <input required name="price" type="number" min="1" max="1000000" placeholder="ADA" />
                </label>
                <label>
                  Charity share · % net
                  <input required name="share" type="number" min="1" max="100" placeholder="1–100" />
                </label>
              </div>
              <p>
                Net proceeds are the sale price after agreed fees. The split and payout address must be
                approved before a sale.
              </p>
              <label className="stConsent">
                <input required name="rights" type="checkbox" />
                <span>
                  I own this work or have permission to share it.{' '}
                  {album.local
                    ? 'Save this preview in this browser.'
                    : 'Publish this preview, handle and proposal publicly for review.'}
                </span>
              </label>
              <button className="stPrimary" disabled={session.busy || loading}>
                {session.busy ? 'Saving…' : album.local ? 'Save local preview' : 'Publish preview'}{' '}
                <ArrowUpRight size={18} />
              </button>
            </form>
          )}
          {session.error && <p role="alert">{session.error}</p>}
        </div>
      </div>
      {mine.length > 0 && (
        <div className="stMine">
          <h2>My submissions</h2>
          {mine.map((w) => (
            <div key={w.id}>
              <img src={w.image} alt="" />
              <span>
                {w.title}
                <a href={orgPage(w.org)}>{w.org.name} ↗</a>
              </span>
              <button
                aria-label={'Remove ' + w.title}
                disabled={session.busy}
                onClick={async () => {
                  if (!window.confirm('Remove this preview from your gallery and the charity page?'))
                    return
                  const f = new FormData()
                  f.set('id', w.id)
                  if (await session.send('remove', f)) reset()
                }}
              >
                <Trash2 size={17} />
              </button>
            </div>
          ))}
        </div>
      )}
    </>
  )
}

export default function Studio() {
  const session = useAlbum()
  const { data: album } = session
  const [page, setPage] = useState({ view: 'drop', id: '' })
  const [query, search] = useState('')
  useEffect(() => {
    const p = pageOptions()
    setPage({ view: p.get('view') || 'drop', id: p.get('id') || '' })
  }, [])
  const { view, id } = page
  const works = album?.works || []
  const orgs = nominations(works)
  const org = orgs.get(id)
  const added = view === 'new' || view === 'charity'
  const creator = view === 'artists' && id
  const list = works.filter(
    (w) =>
      (!creator || w.artist === creator) &&
      (!added || (orgs.has(w.org.id) && (!id || id === w.org.id))) &&
      [w.artist, w.org.name, w.org.website, w.title, causes[w.org.which].title]
        .join(' ')
        .toLowerCase()
        .includes(query.toLowerCase().trim()),
  )
  return (
    <main className="stCommunity">
      <div className="stWrap">
        <div className="stTop">
          <a className="brand" href={homeURL}>
            <Logo small />
            HappyWorld
          </a>
          <a className="stText" href={artURL}>
            <ArrowLeft size={15} />
            Art Room
          </a>
          {album?.artist && (
            <button className="stText" onClick={() => session.send('logout')}>
              {album.local ? 'Switch profile' : 'Sign out'}
            </button>
          )}
        </div>
        <div className="stTabs">
          {[
            ['artists', 'Artists'],
            ['new', 'New charities'],
            ['drop', 'Drop art'],
          ].map(([key, label]) => (
            <a
              key={key}
              aria-current={key === view || (added && key === 'new') ? 'page' : undefined}
              href={gallery(key)}
            >
              {label}
            </a>
          ))}
        </div>
        {!album ? (
          <p role="status">{session.error || 'Opening the studio…'}</p>
        ) : (
          <>
            {album.local && <div className="stLocal">Preview mode · Saved only in this browser</div>}
            {view === 'drop' ? (
              <Drop key={album.artist} session={session} album={album} />
            ) : (
              <>
                <div className="stIntro">
                  <div className="stEyebrow">
                    {org ? causes[org.which].title + ' · Unverified website' : 'Community · Art Room'}
                  </div>
                  <h1>
                    {org?.name || (creator ? '@' + creator : added ? 'New charities' : 'Artists')}
                  </h1>
                  {org && <p>{org.website}</p>}
                  <p>
                    {added
                      ? 'Artists nominate these organizations. Check the charity independently before giving.'
                      : 'Explore artwork by artist and see which cause each piece supports.'}{' '}
                    All works are previews. No sales are open.
                  </p>
                </div>
                {(works.length > 0 || query) && (
                  <input
                    className="stSearch"
                    type="search"
                    aria-label="Filter community artworks"
                    placeholder="Search artist, artwork or charity"
                    value={query}
                    onChange={(e) => search(e.target.value)}
                  />
                )}
                {list.length > 0 ? (
                  <>
                    {view === 'new' && (
                      <div className="stPicks">
                        {Array.from(orgs.values())
                          .filter((o) => list.some((w) => w.org.id === o.id))
                          .map((o) => (
                            <a key={o.id} href={orgPage(o)}>
                              {o.name} ↗
                            </a>
                          ))}
                      </div>
                    )}
                    {view === 'artists' && !creator && (
                      <div className="stPicks">
                        {[...new Set(list.map((w) => w.artist))].map((a) => (
                          <a key={a} href={gallery('artists', a)}>
                            @{a}
                          </a>
                        ))}
                      </div>
                    )}
                    <GalleryGrid works={list} />
                  </>
                ) : (
                  <div className="stEmpty">
                    <ImagePlus size={38} />
                    <h2>
                      {query
                        ? 'No results for this search'
                        : added
                          ? 'No new proposals here yet'
                          : 'Share a first work'}
                    </h2>
                    {query ? (
                      <button className="stText" onClick={() => search('')}>
                        Clear search
                      </button>
                    ) : (
                      <a className="stPrimary" href={studioURL}>
                        {added ? 'Nominate a charity' : 'Drop your art'} <ArrowUpRight size={18} />
                      </a>
                    )}
                  </div>
                )}
              </>
            )}
          </>
        )}
        <div className="stFlow">
          {['Upload original art', 'Choose a beneficiary', 'Mint after purchase'].map((label, i) => (
            <div key={label}>
              <small>0{i + 1}</small>
              <h3>{label}</h3>
              <p>
                {
                  [
                    'Your name and image appear together in the Art Room.',
                    'A website creates a proposed page. HappyWorld checks permissions and proceeds before selling.',
                    'Once approved, a future purchase will trigger Cardano minting through NMKR. Uploading creates no token.',
                  ][i]
                }
              </p>
            </div>
          ))}
        </div>
      </div>
    </main>
  )
}
