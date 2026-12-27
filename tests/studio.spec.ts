import { expect, test } from '@playwright/test'
import { recipient } from '../src/submissions'

test('recognize existing charity domains and do not retain query data on new sites', () => {
  const f = new FormData()
  f.set('organization', 'site')
  f.set('website', 'https://www.WATER.org/give')
  expect(recipient(f).id).toBe('water-org')
  f.set('cause', 'water')
  f.set('website', 'example.org/one?private=token#campaign')
  expect(recipient(f)).toMatchObject({
    name: 'example.org',
    website: 'https://example.org/one',
    id: 'site-example.org',
  })
  for (const bad of [
    'http://127.0.0.1',
    'file:///abc',
    'localhost',
    'https://abc@example.org',
    'not valid',
  ]) {
    f.set('website', bad)
    expect(() => recipient(f)).toThrow(/public website/)
  }
})

test('artist proposals appear on the right public pages while only the owner can remove them', async ({
  page,
  browser,
  request,
}) => {
  const id = 'creator_' + Date.now()
  const passphrase = 'temporary studio testing'
  const headers = { origin: 'http://127.0.0.1:3366', 'x-happyworld': 'studio' }
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('/art-room')
  await page.locator('.roomCommunity').getByText('Drop art').click()
  await page.getByLabel('Artist handle').fill(id)
  await page.getByLabel('Passphrase').fill(passphrase)
  await page.getByText('Create artist account', { exact: true }).click()
  const publish = async (n: number, title: string, domain: string) => {
    await page.getByLabel('Choose artwork').setInputFiles('public/art/' + n + '.webp')
    await page.locator('.stDrop img').waitFor({ timeout: 7000 })
    await page.getByLabel('Artwork title').fill(title)
    await page.getByLabel('Beneficiary').selectOption('site')
    await page.getByLabel('Charity website').fill(domain)
    await page.getByLabel('Charity name').fill(n ? 'Another name' : 'Example Water Project')
    await page.locator('select[name=cause]').selectOption('water')
    await page.getByLabel('Proposed price').fill('50')
    await page.getByLabel('Charity share').fill('90')
    await page.getByRole('checkbox').check()
    await page.getByText('Publish preview', { exact: true }).click()
    await page.getByText('See charity page').click()
  }
  await publish(0, 'Blue Horizon', 'example.org')
  await expect(page.locator('h1')).toHaveText('Example Water Project')
  await page.locator('.stTabs').getByText('Drop art').click()
  await expect(page.locator('option[value="site-example.org"]')).toContainText('Example Water Project')
  await publish(1, 'Red Horizon', 'https://www.example.org/give')
  await expect(page.locator('h1')).toHaveText('Example Water Project')
  await expect(page.locator('.stGrid .stArt')).toHaveCount(2)
  const visitor = await browser.newPage()
  await visitor.goto(page.url())
  const image = visitor.getByLabel('Open Blue Horizon')
  await expect(image).toBeVisible()
  await expect
    .poll(() => image.locator('img').evaluate((el: HTMLImageElement) => el.naturalWidth))
    .toBeGreaterThan(0)
  await image.click()
  await expect(visitor.getByRole('dialog')).toContainText('90%')
  await visitor.locator('.stDetail .stBy').click()
  await expect(visitor.locator('h1')).toHaveText('@' + id)
  await visitor.close()
  await page.locator('.stTabs').getByText('Drop art').click()
  await publish(4, 'Silver Horizon', 'water.org')
  await expect(page.locator('.stShelf')).toContainText('Silver Horizon')
  await expect(page.locator('.storeIntro h1')).toHaveText('Water.org')
  const route = '/api/studio'
  const album = await (await request.get(route)).json()
  expect(album.artist).toBe('')
  expect(album.works[0]).not.toHaveProperty('art')
  const multipart = { action: 'remove', id: album.works[0].id }
  expect((await request.post(route, { headers, multipart })).status()).toBe(401)
  expect(
    (
      await request.post(route, {
        headers: { ...headers, origin: 'https://unrelated.invalid' },
        multipart,
      })
    ).status(),
  ).toBe(403)
  const account = { action: 'register', artist: id, password: passphrase }
  expect((await request.post(route, { headers, multipart: account })).status()).toBe(409)
  account.artist = 'other_' + Date.now()
  expect((await request.post(route, { headers, multipart: account })).ok()).toBe(true)
  const other = await (await request.post(route, { headers, multipart })).json()
  expect(other.works).toHaveLength(3)
  const owner = await (await page.request.post(route, { headers, multipart })).json()
  expect(owner.works).toHaveLength(2)
  expect((await page.request.post(route, { headers, multipart: { action: 'mint' } })).status()).toBe(
    400,
  )
  await page.request.post(route, { headers, multipart: { action: 'logout' } })
  expect((await page.request.post(route, { headers, multipart })).status()).toBe(401)
  expect(
    (
      await page.request.post(route, {
        headers,
        multipart: { action: 'login', artist: id, password: passphrase },
      })
    ).ok(),
  ).toBe(true)
  expect(errors).toEqual([])
})

test('private review prepares a clean draft without overwriting a previous export', async () => {
  const { DatabaseSync } = await import('node:sqlite')
  const { createHash, randomUUID } = await import('node:crypto')
  const { mkdtempSync, readFileSync, rmSync } = await import('node:fs')
  const { tmpdir } = await import('node:os')
  const { join } = await import('node:path')
  const { execFileSync } = await import('node:child_process')
  const path = mkdtempSync(join(tmpdir(), 'hw-review-'))
  try {
    const dbPath = join(path, 'work.sqlite')
    const db = new DatabaseSync(dbPath)
    const id = randomUUID()
    const image = readFileSync('public/art/0.webp')
    const details = {
      title: 'Test',
      org: { website: 'https://example.org/', name: 'Test nonprofit' },
      price: 33,
      share: 80,
    }
    db.exec(
      'CREATE TABLE submissions (id TEXT PRIMARY KEY,artist TEXT,created INTEGER,details TEXT,checksum TEXT,art BLOB)',
    )
    db.prepare('INSERT INTO submissions VALUES(?,?,?,?,?,?)').run(
      id,
      'artist',
      Date.now(),
      JSON.stringify(details),
      createHash('sha256').update(image).digest('hex'),
      image,
    )
    db.close()
    const run = (...args: string[]) =>
      execFileSync(process.execPath, ['scripts/review-art.mjs', ...args], {
        env: { ...process.env, STUDIO_DB_PATH: dbPath },
        stdio: 'pipe',
      }).toString()
    expect(JSON.parse(run()).id).toBe(id)
    run(id, path)
    const copy = JSON.parse(readFileSync(join(path, id + '.review.json'), 'utf8'))
    expect(copy.proposal).toEqual(details)
    expect(copy.state).toBe('proposal')
    expect(copy.draft.tokenname).toHaveLength(32)
    expect(
      Buffer.from(copy.draft.previewImageNft.fileFromBase64, 'base64').subarray(8, 12).toString(),
    ).toBe('WEBP')
    expect(() => run(id, path)).toThrow(/EEXIST/)
  } finally {
    rmSync(path, { force: true, recursive: true })
  }
})
