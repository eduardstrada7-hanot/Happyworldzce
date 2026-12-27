import { type NextRequest, NextResponse } from 'next/server'
import { DatabaseSync } from 'node:sqlite'
import { randomBytes, randomUUID, createHash, scrypt, timingSafeEqual } from 'node:crypto'
import sharp from 'sharp'
import {
  proposal,
  handle,
  checkFile,
  maxBytes,
  type Work,
  type Proposal,
} from '../../../src/submissions'

export const runtime = 'nodejs'
const cookie = 'hw-studio'
const headers = { 'Cache-Control': 'private, no-store' }
const fail = (error: string, status = 400) => NextResponse.json({ error }, { status, headers })
const digest = (value: string | Buffer) => createHash('sha256').update(value).digest('hex')
const secret = (password: string, salt: string) =>
  new Promise<Buffer>((resolve, reject) => {
    scrypt(password, salt, 64, { N: 131072, r: 8, p: 1, maxmem: 160 * 1024 * 1024 }, (e, key) =>
      e ? reject(e) : resolve(key),
    )
  })
let connection: DatabaseSync | undefined
function database() {
  if (connection) return connection
  const db = new DatabaseSync(process.env.STUDIO_DB_PATH!)
  db.exec(`PRAGMA busy_timeout=5000;
 CREATE TABLE IF NOT EXISTS artists (artist TEXT PRIMARY KEY,salt TEXT NOT NULL,verifier BLOB NOT NULL);
 CREATE TABLE IF NOT EXISTS sessions (hash TEXT PRIMARY KEY,artist TEXT NOT NULL REFERENCES artists(artist),expires INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS submissions (id TEXT PRIMARY KEY,artist TEXT NOT NULL REFERENCES artists(artist),created INTEGER NOT NULL,details TEXT NOT NULL,art BLOB NOT NULL,mime TEXT NOT NULL,checksum TEXT NOT NULL,preview BLOB NOT NULL,UNIQUE(artist,checksum));
 CREATE TABLE IF NOT EXISTS attempts (bucket TEXT PRIMARY KEY,expires INTEGER NOT NULL,count INTEGER NOT NULL);`)
  connection = db
  return db
}
const configured = () => !!process.env.STUDIO_DB_PATH && !!process.env.STUDIO_ORIGIN
function current(req: NextRequest) {
  const key = digest(req.cookies.get(cookie)?.value || '')
  const row = database()
    .prepare('SELECT artist FROM sessions WHERE hash=? AND expires>?')
    .get(key, Date.now())
  return { artist: String(row?.artist || ''), key }
}
function album(artist: string) {
  const works = database()
    .prepare('SELECT id,artist,details,created FROM submissions ORDER BY created DESC')
    .all()
    .map(
      (row) =>
        ({
          ...JSON.parse(String(row.details)),
          id: row.id,
          artist: row.artist,
          created: row.created,
          image: '/api/studio?image=' + row.id,
        }) as Work,
    )
  return NextResponse.json({ artist, works, local: false }, { headers })
}
export function GET(req: NextRequest) {
  if (!configured()) return NextResponse.json({ artist: '', local: true, works: [] }, { headers })
  const id = req.nextUrl.searchParams.get('image')
  if (id) {
    const row = database().prepare('SELECT preview FROM submissions WHERE id=?').get(id)
    if (!row) return fail('Preview unavailable.', 404)
    return new NextResponse(new Uint8Array(row.preview as Uint8Array), {
      headers: { ...headers, 'Content-Type': 'image/webp', 'X-Content-Type-Options': 'nosniff' },
    })
  }
  return album(current(req).artist)
}

async function auth(f: FormData, action: string, oldKey: string) {
  const db = database()
  const artist = handle(String(f.get('artist') || '')),
    pw = String(f.get('password') || '')
  if (pw.length < 12 || pw.length > 128) return fail('Choose a passphrase with 12–128 characters.')
  db.prepare('DELETE FROM attempts WHERE expires<=?').run(Date.now())
  const bucket = db
    .prepare(
      'INSERT INTO attempts VALUES(?,?,1) ON CONFLICT(bucket) DO UPDATE SET count=count+1 RETURNING count',
    )
    .get(artist, Date.now() + 600000)
  if (Number(bucket?.count) > 10) return fail('Please try again in ten minutes.', 429)
  const user = db.prepare('SELECT salt,verifier FROM artists WHERE artist=?').get(artist)
  const salt = String(user?.salt || randomBytes(24).toString('hex'))
  const verifier = await secret(pw, salt)
  if (action === 'register') {
    const added = db.prepare('INSERT OR IGNORE INTO artists VALUES(?,?,?)').run(artist, salt, verifier)
    if (!added.changes) return fail('This artist handle is taken. Sign in or try another.', 409)
  } else if (!user || !timingSafeEqual(verifier, user.verifier as Uint8Array))
    return fail('Check your artist handle and passphrase.', 401)
  const token = randomBytes(32).toString('hex')
  db.prepare('DELETE FROM sessions WHERE hash=? OR expires<=?').run(oldKey, Date.now())
  db.prepare('INSERT INTO sessions VALUES(?,?,?)').run(digest(token), artist, Date.now() + 86400000)
  const response = album(artist)
  response.cookies.set(cookie, token, {
    httpOnly: true,
    secure: process.env.STUDIO_ORIGIN!.startsWith('https://'),
    sameSite: 'lax',
    path: '/api/studio',
    maxAge: 86400,
  })
  return response
}

async function publish(f: FormData, artist: string) {
  const record = proposal(f)
  const file = f.get('art')
  if (!(file instanceof File)) return fail('Choose an image first.')
  checkFile(file)
  const data = Buffer.from(await file.arrayBuffer())
  const photo = sharp(data, { limitInputPixels: 24000000, failOn: 'warning' })
  let preview: Buffer
  try {
    const meta = await photo.metadata()
    if (
      !['jpeg', 'webp', 'png'].includes(meta.format) ||
      file.type !== 'image/' + meta.format ||
      (meta.pages || 1) !== 1
    )
      throw Error()
    preview = await photo
      .rotate()
      .resize({ width: 1150, height: 1150, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 88 })
      .toBuffer()
  } catch {
    return fail('Choose a valid still image up to 24 megapixels.')
  }
  const db = database()
  db.exec('BEGIN IMMEDIATE')
  try {
    const existing = db
      .prepare(
        "SELECT details FROM submissions WHERE json_extract(details,'$.org.id')=? ORDER BY created LIMIT 1",
      )
      .get(record.org.id)
    if (existing) record.org = (JSON.parse(String(existing.details)) as Proposal).org
    const rows = db.prepare('SELECT count(*) AS n FROM submissions WHERE artist=?').get(artist)
    if (Number(rows?.n) >= 30) throw Error('This pilot allows 30 works per artist.')
    const result = db
      .prepare('INSERT OR IGNORE INTO submissions VALUES(?,?,?,?,?,?,?,?)')
      .run(
        randomUUID(),
        artist,
        Date.now(),
        JSON.stringify(record),
        data,
        file.type,
        digest(data),
        preview,
      )
    if (!result.changes) throw Error('This artwork is already in your gallery.')
    db.exec('COMMIT')
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
  return album(artist)
}

export async function POST(req: NextRequest) {
  if (!configured()) return fail('Studio is in local preview mode.', 503)
  if (
    req.headers.get('origin') !== process.env.STUDIO_ORIGIN ||
    req.headers.get('x-happyworld') !== 'studio'
  )
    return fail('Invalid origin.', 403)
  const length = Number(req.headers.get('content-length'))
  if (!length || length > maxBytes + 32768) return fail('Check the upload size.', 413)
  try {
    const f = await req.formData(),
      action = String(f.get('action'))
    const { artist, key } = current(req)
    if (action === 'register' || action === 'login') return await auth(f, action, key)
    if (action === 'logout') {
      database().prepare('DELETE FROM sessions WHERE hash=?').run(key)
      const response = album('')
      response.cookies.set(cookie, '', { path: '/api/studio', maxAge: 0 })
      return response
    }
    if (!artist) return fail('Sign in again to continue.', 401)
    if (action === 'publish') return await publish(f, artist)
    if (action === 'remove') {
      database()
        .prepare('DELETE FROM submissions WHERE id=? AND artist=?')
        .run(String(f.get('id')), artist)
      return album(artist)
    }
    return fail('Unknown action.')
  } catch (e) {
    const reason = e instanceof Error ? e.message : ''
    return fail(
      /^(Use 3|Choose |Please check|Check the proposed|Confirm |Enter the public|Select an|This pilot|This artwork)/.test(
        reason,
      )
        ? reason
        : 'Could not process the request. Try again.',
    )
  }
}
