import { test, expect } from '@playwright/test'
import { causes } from '../src/causes'
import { getShop, organizations, roster, routeList, shopURL, titles } from '../src/catalog'

test('90 different organizations across nine causes with individual sources', () => {
  expect(roster).toHaveLength(9)
  expect(new Set(organizations.map((o) => o.id)).size).toBe(90)
  expect(new Set(organizations.map((o) => o.name)).size).toBe(90)
  expect(new Set(organizations.map((o) => new URL(o.website).hostname)).size).toBe(90)
  expect(new Set(organizations.map((o) => o.series)).size).toBe(90)
  expect(routeList).toHaveLength(99)
  for (const [i, group] of roster.entries()) {
    expect(group).toHaveLength(10)
    expect(group[0].name).toBe(causes[i].org)
    for (const org of group) {
      expect(getShop([causes[i].id, org.id])?.org).toEqual(org)
      expect(org.website.startsWith('https://')).toBeTruthy()
      expect(org.mission.length).toBeGreaterThan(55)
    }
  }
  expect(getShop(['water', 'wwf'])).toBeNull()
})

test('each static category links to all ten matching store pages', async ({ request }) => {
  for (const [i, group] of roster.entries()) {
    const response = await request.get(shopURL(i))
    expect(response.ok()).toBeTruthy()
    const html = await response.text()
    expect(html.match(/class="orgLine"/g)).toHaveLength(10)
    await Promise.all(
      group.map(async (org) => {
        const href = shopURL(i, org.id)
        expect(html).toContain('href="' + href + '"')
        const detail = await request.get(href)
        expect(detail.ok()).toBeTruthy()
        const body = await detail.text()
        expect(body).toContain('href="' + org.website + '"')
        expect(body).toContain(org.series)
        expect(body.match(/aria-label="Show /g)).toHaveLength(3)
        expect(body).not.toContain('href="https://pay.nmkr.io')
      }),
    )
  }
  expect((await request.get('/causes/water/wwf')).status()).toBe(404)
})

test('filter by organization, open an individual collection, browse and save', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('/causes/water')
  await page.getByRole('searchbox').fill('no matching name')
  await expect(page.locator('.orgLine')).toHaveCount(0)
  await page.getByText('Show all ten organizations').click()
  await page.getByRole('searchbox').fill('WaterAid')
  await expect(page.locator('.orgLine')).toHaveCount(1)
  await page.locator('.orgLine').click()
  await expect(page.locator('h1')).toHaveText('WaterAid America')
  await expect(page.getByText('Official website')).toHaveAttribute('href', roster[0][2].website)
  await page.getByLabel('Save organization').click()
  for (const name of titles[0]) {
    await page.getByLabel('Show ' + name).click()
    await expect(page.locator('.artMain strong')).toHaveText(name)
  }
  await page.locator('.largePrint').click()
  await expect(page.getByRole('dialog')).toHaveAccessibleName(roster[0][2].series)
  await page.keyboard.press('ArrowRight')
  await expect(page.locator('dialog strong')).toHaveText(titles[0][0])
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.locator('h1')).toHaveText('WaterAid America')
  await page.reload()
  await expect(page.getByLabel('Remove from saved')).toBeVisible()
  await page.getByText('Next organization').click()
  await expect(page.locator('h1')).toHaveText('The Water Project')
  expect(errors).toEqual([])
})
