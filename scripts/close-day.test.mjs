import { test } from 'node:test'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import assert from 'node:assert/strict'

test('the close job is local by default and only uploads once when explicitly enabled', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'soul-test-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  process.env.SOUL_ARCHIVE_DIR = dir
  process.env.NMKR_API_KEY = 'mock-key'
  process.env.NMKR_SOUL_PROJECT_UID = '00000000-1111-2222-3333-444444444444'
  const day = '2024-02-29'
  const stub = t.mock.method(globalThis, 'fetch', async (url, init) => {
    assert.equal(url, 'https://studio-api.nmkr.io/v2/UploadNft/' + process.env.NMKR_SOUL_PROJECT_UID)
    assert.equal(init.method, 'POST')
    assert.equal(init.headers.Authorization, 'Bearer mock-key')
    assert.equal(JSON.parse(init.body).tokenname, 'HWSoul20240229')
    return Response.json({ nftUid: 'mock-id', ipfsHashMainnft: 'mock-hash' })
  })
  process.argv = ['node', 'close-day.mjs', day]
  await import('./close-day.mjs?draft')
  assert.equal(stub.mock.callCount(), 0)
  process.argv.push('--upload')
  await import('./close-day.mjs?upload')
  const receipt = await readFile(join(dir, 'HWSoul20240229.receipt.json'), 'utf8')
  assert.equal(JSON.parse(receipt).nftUid, 'mock-id')
  assert.equal(receipt.includes('mock-key'), false)
  await assert.rejects(import('./close-day.mjs?duplicate'), /already attempted/)
  process.argv[2] = '2099-01-01'
  await assert.rejects(import('./close-day.mjs?future'), /completed/)
  assert.equal(stub.mock.callCount(), 1)
})
