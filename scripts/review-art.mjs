// Private, read-only operator tool. A proposal is never an authorization to sell or mint.
import { DatabaseSync } from 'node:sqlite'
import { createHash } from 'node:crypto'
import { realpathSync, writeFileSync } from 'node:fs'
import { resolve, sep, isAbsolute } from 'node:path'
import sharp from 'sharp'

const [id, target, ...extra] = process.argv.slice(2)
const database = process.env.STUDIO_DB_PATH
if (!database || !isAbsolute(database))
  throw Error('Set STUDIO_DB_PATH to an absolute path to your pilot database.')
const db = new DatabaseSync(database, { readOnly: true })
try {
  if (!id) {
    const works = db
      .prepare('SELECT id,artist,created,details FROM submissions ORDER BY created DESC')
      .all()
    for (const row of works) {
      const { title, org, price, share } = JSON.parse(row.details)
      console.log(
        JSON.stringify({
          id: row.id,
          artist: row.artist,
          submitted: new Date(row.created),
          title,
          website: org.website,
          price,
          share,
        }),
      )
    }
  } else {
    if (!/^[0-9a-f-]{36}$/.test(id) || !target || !isAbsolute(target) || extra.length)
      throw Error('Usage: npm run studio:review -- SUBMISSION_ID /absolute/private/review-directory')
    const dir = realpathSync(target)
    const root = realpathSync(process.cwd())
    if (dir === root || dir.startsWith(root + sep))
      throw Error('Use an existing private directory outside the site.')
    const row = db
      .prepare('SELECT artist,created,details,checksum,art FROM submissions WHERE id=?')
      .get(id)
    if (!row) throw Error('Submission unavailable.')
    if (createHash('sha256').update(row.art).digest('hex') !== row.checksum)
      throw Error('Artwork checksum changed.')
    const proposal = JSON.parse(row.details)
    // Keep the submitted resolution. Flatten orientation and strip embedded image metadata.
    const cleaned = await sharp(row.art, { limitInputPixels: 24000000 })
      .rotate()
      .webp({ lossless: true })
      .toBuffer()
    const draft = {
      tokenname: id.replaceAll('-', ''),
      displayname: proposal.title,
      description: [`By @${row.artist} for ${proposal.org.name}.`, proposal.story]
        .filter(Boolean)
        .join(' '),
      previewImageNft: { mimetype: 'image/webp', fileFromBase64: cleaned.toString('base64') },
    }
    const review = {
      state: 'proposal',
      id,
      artist: row.artist,
      submitted: new Date(row.created),
      originalSha256: row.checksum,
      proposal,
      draft,
    }
    const out = resolve(dir, id + '.review.json')
    writeFileSync(out, JSON.stringify(review, null, 2) + '\n', { flag: 'wx', mode: 0o600 })
    console.log('Wrote a private draft for review. No upload, sale or mint took place.', out)
  }
} finally {
  db.close()
}
