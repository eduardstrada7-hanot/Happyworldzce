// Run after midnight Eastern on a private host. Always prepare a reviewable draft first.
import { mkdir, writeFile, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { easternDay, shiftDay, printSvg, studioDraft } from '../src/daily.ts'
const today = easternDay()
const args = process.argv.slice(2)
const upload = args.includes('--upload')
const dates = args.filter((arg) => arg !== '--upload')
if (dates.length > 1) throw new Error('Pass a single date or omit it to close yesterday.')
const day = dates[0] ?? shiftDay(today, -1)
if (day >= today) throw new Error('Use a completed New York calendar day.')
const svg = printSvg(day)
const draft = studioDraft(day, Buffer.from(svg).toString('base64'))
const directory = process.env.SOUL_ARCHIVE_DIR || 'out/soul'
const base = join(directory, draft.tokenname)
await mkdir(directory, { recursive: true })
async function save(suffix, value) {
  const path = base + suffix
  try {
    await writeFile(path, value, { flag: 'wx' })
  } catch (error) {
    if (error.code !== 'EEXIST' || (await readFile(path, 'utf8')) !== value) throw error
  }
  console.log(path)
}
await save('.svg', svg)
await save('.json', JSON.stringify(draft, null, 2))

// Uploading a token to Studio is separate from minting and activating a sale.
// Never retry an ambiguous request automatically. This requires persistent storage.
if (upload) {
  const project = process.env.NMKR_SOUL_PROJECT_UID
  const key = process.env.NMKR_API_KEY?.trim()
  if (
    !project?.match(/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i) ||
    !key ||
    !process.env.SOUL_ARCHIVE_DIR
  )
    throw new Error('Studio upload requires NMKR_SOUL_PROJECT_UID, NMKR_API_KEY and SOUL_ARCHIVE_DIR.')
  try {
    await writeFile(base + '.attempt', JSON.stringify({ project, started: new Date().toISOString() }), {
      flag: 'wx',
    })
  } catch (error) {
    if (error.code !== 'EEXIST') throw error
    throw new Error(
      'Upload already attempted. Reconcile the Studio token with the receipt before retrying.',
    )
  }
  const response = await fetch('https://studio-api.nmkr.io/v2/UploadNft/' + project, {
    method: 'POST',
    redirect: 'error',
    signal: AbortSignal.timeout(30000),
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key },
    body: JSON.stringify(draft),
  })
  if (!response.ok)
    throw new Error('Studio upload returned HTTP ' + response.status + '. Check Studio before retrying.')
  const { nftUid, ipfsHashMainnft } = await response.json()
  if (!nftUid) throw new Error('Missing token UID. Check Studio before retrying.')
  await save('.receipt.json', JSON.stringify({ project, nftUid, ipfsHashMainnft, day }, null, 2))
}
