import { test, expect, type Page } from '@playwright/test'
import { approvedPayLink, causes, first, lab, end } from '../src/causes'

async function at(page: Page, position: number) {
  await expect
    .poll(() =>
      page.evaluate((end) => (scrollY * end) / (document.body.scrollHeight - innerHeight), end),
    )
    .toBeCloseTo(position, 2)
}
test('3D gallery, reverse scroll and click to inspect a work', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.goto('/')
  await expect(page.locator('.ready:not(.lite) canvas')).toHaveCount(1)
  await expect(page.locator('.treeTargets .node')).toHaveCount(causes.length)
  await page.getByRole('button', { name: 'Explore Oceans' }).click()
  await page.waitForURL(/\/causes\/ocean$/, { waitUntil: 'commit' })
  await expect(page.locator('.orgLine')).toHaveCount(10)
  await page.getByLabel('HappyWorld home').click()
  await expect(page.locator('.ready canvas')).toHaveCount(1, { timeout: 25000 })
  await page.getByRole('button', { name: 'Explore causes' }).click()
  await at(page, first)
  await page.mouse.click(570, 380)
  await page.waitForURL(/\/causes\/water$/, { waitUntil: 'commit' })
  await expect(page.locator('.orgLine')).toHaveCount(10)
  await page.locator('.orgLine').first().click()
  await expect(page.locator('h1')).toHaveText(causes[0].org)
  await expect(page.getByRole('link', { name: 'Donate directly' })).toHaveAttribute(
    'href',
    causes[0].donate,
  )
  await page.keyboard.press('Escape')
  await page.getByText('Back to gallery').click()
  await expect(page.locator('.ready canvas')).toHaveCount(1, { timeout: 25000 })
  await at(page, first)
  await page.getByRole('button', { name: 'Next cause' }).click()
  await at(page, first + 1)
  await page.keyboard.press('ArrowLeft')
  await at(page, first)
  await page.mouse.wheel(0, 540)
  await at(page, first + 1)
  await page.mouse.wheel(0, -540)
  await at(page, first)
  await page.getByRole('button', { name: 'Pause motion' }).click()
  await expect(page.getByRole('button', { name: 'Enable motion' })).toBeVisible()
  await page.getByRole('button', { name: 'About', exact: true }).click()
  await at(page, lab)
  await expect(page.getByText('NMKR Studio')).toBeInViewport()
  await page.getByRole('button', { name: 'Contact', exact: true }).click()
  await at(page, end)
  await page.getByRole('button', { name: 'Get in touch' }).click()
  await page.getByLabel('Organization or name').fill('Studio example')
  await page.getByLabel('Message').fill('How do we submit artwork?')
  await expect(page.locator('form:valid')).toHaveCount(1)
  expect(errors).toEqual([])
})

test('phone with reduced motion can navigate and give without WebGL', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await expect(page.locator('.ready.lite')).toBeVisible()
  await expect(page.locator('canvas')).toHaveCount(0)
  await expect(page.locator('.treeTargets .node')).toHaveCount(causes.length)
  for (const cause of causes)
    await expect(page.getByRole('button', { name: 'Explore ' + cause.title })).toBeVisible()
  await page.getByRole('button', { name: 'Explore Wildlife' }).click()
  await page.locator('.orgLine').first().click()
  await expect(page.locator('h1')).toHaveText('World Wildlife Fund')
  await page.getByRole('button', { name: 'Save organization' }).click()
  await page.getByLabel('HappyWorld home').click()
  await page.getByRole('button', { name: 'All causes' }).click()
  await page.getByRole('button', { name: 'Saved' }).click()
  await expect(page.locator('.entry')).toHaveCount(1)
  await page.getByRole('button', { name: 'All', exact: true }).click()
  await page.getByRole('searchbox').fill('ocean')
  await page.getByRole('link', { name: /^Oceana / }).click()
  await expect(page.getByRole('link', { name: 'Donate directly' })).toHaveAttribute(
    'href',
    causes[8].donate,
  )
  await page.getByLabel('HappyWorld home').click()
  await page.getByRole('button', { name: 'Explore causes' }).click()
  await at(page, first)
  for (let i = 0; i < causes.length; i++) {
    await expect(page.locator('.panelFallback')).toHaveText(causes[i].title)
    await page.keyboard.press('ArrowRight')
    await at(page, first + i + 1)
  }
  await expect(page.getByRole('button', { name: 'Start a collection' })).toBeInViewport()
  await page.keyboard.press('End')
  await at(page, end)
  await expect(page.getByRole('button', { name: 'Get in touch' })).toBeInViewport()
})
test('only a configured NMKR Pay edition can take a collector to checkout', () => {
  const sample = { artist: 'Test', proceeds: 'Test terms', payUrl: 'https://pay.nmkr.io/?p=test&c=1' }
  expect(approvedPayLink(sample)).toBe(sample.payUrl)
  expect(approvedPayLink()).toBeUndefined()
  expect(approvedPayLink({ ...sample, proceeds: '' })).toBeUndefined()
  expect(
    approvedPayLink({ ...sample, payUrl: 'https://pay.nmkr.io.example.com/?p=test' }),
  ).toBeUndefined()
  expect(approvedPayLink({ ...sample, payUrl: 'https://pay.nmkr.io/' })).toBeUndefined()
})

test('extended search can open a charity profile or fall back to the public directory', async ({
  page,
  request,
}) => {
  const bad = await request.get('/api/nonprofits?q=a')
  expect(bad.status()).toBe(400)
  await page.route('**/api/nonprofits?**', (route) =>
    route.fulfill({
      json: {
        source: 'ProPublica',
        more: false,
        matches: [{ name: 'UNICEF USA', profileUrl: 'https://www.charitynavigator.org/ein/131760110' }],
      },
    }),
  )
  await page.goto('/?lite=1')
  await page.getByRole('button', { name: 'All causes' }).click()
  await page.getByRole('searchbox').fill('United States Fund')
  await page.getByText('Search the wider directory').click()
  await expect(page.getByRole('link', { name: 'UNICEF USA' })).toHaveAttribute(
    'href',
    'https://www.charitynavigator.org/ein/131760110',
  )
  await expect(page.getByRole('link', { name: /Every.org/ })).toHaveAttribute(
    'href',
    'https://www.every.org/search',
  )
})

test('phone touch gestures rotate actual WebGL panels', async ({ browser }) => {
  const phone = await browser.newContext({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 390, height: 844 },
  })
  const page = await phone.newPage()
  await page.goto('http://127.0.0.1:3366/')
  await expect(page.locator('.ready:not(.lite) canvas')).toHaveCount(1)
  await page.getByRole('button', { name: 'Explore causes' }).tap()
  await at(page, first)
  const client = await phone.newCDPSession(page)
  for (const [type, touchPoints] of [
    ['touchStart', [{ x: 287, y: 405 }]],
    ['touchMove', [{ x: 167, y: 405 }]],
    ['touchEnd', []],
  ] as const) {
    await client.send('Input.dispatchTouchEvent', { type, touchPoints: [...touchPoints] })
  }
  await at(page, first + 1)
  await page.touchscreen.tap(195, 420)
  await expect(page.locator('.orgLine').first()).toContainText(causes[1].org)
  await page.getByText('Back to gallery').tap()
  await expect(page.locator('.ready canvas')).toHaveCount(1, { timeout: 25000 })
  await at(page, first + 1)
  await phone.close()
})
