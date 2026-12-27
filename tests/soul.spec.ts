import { test, expect } from '@playwright/test'
import { study } from '../src/mentalphysics'
import { breaths, movements, paths } from '../src/practices'
import { easternDay, edition, shiftDay, printSvg, studioDraft } from '../src/daily'

test('New York calendar rolls over at local midnight in both time offsets', () => {
  expect(easternDay(new Date('2026-07-06T03:59Z'))).toBe('2026-07-05')
  expect(easternDay(new Date('2026-07-06T04:00Z'))).toBe('2026-07-06')
  expect(easternDay(new Date('2026-12-25T04:59Z'))).toBe('2026-12-24')
  expect(easternDay(new Date('2026-12-25T05:00Z'))).toBe('2026-12-25')
  expect(shiftDay('2028-03-01', -1)).toBe('2028-02-29')
  const all = new Set()
  for (let i = 0; i < 32; i++) {
    const day = shiftDay('2026-12-25', i)
    const svg = printSvg(day)
    const draft = studioDraft(day, Buffer.from(svg).toString('base64'))
    expect(draft.tokenname.length).toBeLessThanOrEqual(32)
    expect(Buffer.from(draft.previewImageNft.fileFromBase64, 'base64').toString()).toBe(printSvg(day))
    all.add(draft.description)
    expect(svg).not.toMatch(/<script|href=|foreignObject/)
  }
  expect(all.size).toBe(32)
  expect(() => edition('2026-02-29')).toThrow()
})

test('home enters Soul, logo responds and all illustrated instructions are accessible on mobile', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.goto('/?lite=1')
  await page.locator('.world.ready .soulLink').click()
  await expect(page).toHaveURL(/\/soul$/)
  const logo = page.getByRole('button', { name: 'Spin the HappyWorld logo' })
  await logo.click()
  await expect(logo).toHaveAttribute('style', /120deg/)
  await page.getByText('Begin practice').click()
  for (const [i, x] of breaths.entries()) {
    await page.getByRole('button', { name: x.name, exact: true }).click()
    await expect(page.locator('.sRead')).toContainText(study[i].words)
  }
  await page.getByText('Harmonic', { exact: true }).click()
  await expect(page.locator('.sGuide h3').first()).toHaveText('Harmonic warm-up')
  await page.getByText('Belly', { exact: true }).click()
  await expect(page.locator('.sGuide h3').first()).toHaveText('Belly breathing')
  await page.getByText('Continue to movement').click()
  for (const m of movements) {
    await page.getByRole('button', { name: m.area, exact: true }).click()
    const image = page.getByRole('img', { name: m.name })
    await expect(image).toBeVisible()
    await expect.poll(() => image.evaluate((i: HTMLImageElement) => i.naturalWidth)).toBe(512)
    await expect(page.locator('.movement .sGuide')).toContainText(m.care)
  }
  await page.getByRole('button', { name: 'Pelvic strength', exact: true }).click()
  await expect(page.getByText('Start timer')).toHaveCount(0)
  await page.getByText('Today’s reflection', { exact: true }).click()
  await page.getByText('Explore the store').click()
  await expect(page.getByRole('dialog')).toContainText('Preview only')
  await expect(page.locator('a[href^="https://pay.nmkr.io"]')).toHaveCount(0)
  const quote = await page.locator('dialog blockquote').textContent()
  await page.getByLabel('Previous day').click()
  await expect(page.locator('dialog blockquote')).not.toHaveText(quote!)
  await page.getByText('Artwork and NFT draft').click()
  const download = page.waitForEvent('download')
  await page.getByText('NMKR draft', { exact: true }).click()
  expect((await download).suggestedFilename()).toMatch(/^HWSoul\d{8}\.json$/)
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  expect(errors).toEqual([])
})

test('timings, automatic progression, pause on leaving, local progress and side switching', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.clock.install({ time: new Date('2026-12-25T18:00:00Z') })
  await page.goto('/soul')
  await page.getByText('Begin practice').click()
  await page.getByRole('checkbox').check()
  await page.clock.pauseAt(new Date('2026-12-25T18:02:00Z'))
  await page.getByText('Start breathing').click()
  const cue = page.locator('.sTiming strong')
  await expect(cue).toHaveText('Inhale')
  await page.clock.runFor(3100)
  await expect(cue).toHaveText('Exhale')
  await page.clock.runFor(3000)
  await expect(cue).toHaveText('Breathe freely')
  await expect(page.locator('.isRest')).toContainText(study[0].words)
  await page.clock.runFor(30000)
  await expect(cue).toHaveText('Settle in')
  await expect(page.locator('.sRead h3')).toHaveText(breaths[1].name)
  await page.clock.runFor(12000)
  await expect(cue).toHaveText('Inhale')
  await page.locator('#reflect').scrollIntoViewIfNeeded()
  await expect(cue).toHaveText('Paused')
  await page.reload()
  await expect(page.getByLabel('Memory Developing, completed')).toHaveCount(1)
  await page.getByRole('button', { name: 'Neck', exact: true }).click()
  await page.getByText('Start timer').click()
  await page.clock.runFor(15100)
  await page.getByText('Switch sides', { exact: true }).click()
  await expect(page.locator('.sStatus')).toHaveText('Second side')
})
test('open store switches to the newly closed date at midnight Eastern', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-26T04:59:30Z') })
  await page.goto('/soul#store')
  const day = page.getByLabel('Edition date')
  await expect(day).toHaveValue('2026-12-24')
  await page.clock.fastForward(32000)
  await expect(day).toHaveValue('2026-12-25')
  await expect(page.locator('dialog blockquote')).toContainText(edition('2026-12-25').description)
})

test('mantra attribution and guided sequences reflect the selected practice', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/soul')
  await page.getByText('Begin practice').click()
  const mantra = page.locator('.sMantra')
  await mantra.getByText('HappyWorld', { exact: true }).click()
  await expect(mantra).toContainText(breaths[0].mantra)
  await mantra.getByText('My words', { exact: true }).click()
  await page.getByLabel('Your mantra for this breath').fill('A thought of my own')
  await expect(mantra.locator('blockquote')).toContainText('A thought of my own')
  await mantra.getByText('Dingle', { exact: true }).click()
  await expect(mantra).toContainText(study[0].words)
  await page.getByText('Continue to movement').click()
  for (const path of paths.slice(1)) {
    await page.locator('.sPaths').getByText(path.name, { exact: true }).click()
    await expect(page.locator('.areas button')).toHaveText(path.poses.map((i) => movements[i].name))
    await expect(page.locator('.movement .sGuide')).toContainText(movements[path.poses[0]].benefit)
  }
})
