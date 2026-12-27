import { test, expect } from '@playwright/test'
import { exhibition, roster, artKey, shopURL, matches, coverWork } from '../src/catalog'

test('Art Room has 270 unique previews and leads with one from each cause', () => {
  expect(exhibition.length).toBe(270)
  expect(new Set(exhibition.map((p) => p.key)).size).toBe(270)
  for (const [i, group] of roster.entries()) {
    expect(exhibition[i].org).toEqual(group[1])
    expect(exhibition[i].work).toBe(coverWork(group[1]))
    expect(exhibition.filter((p) => p.org.which === i)).toHaveLength(30)
  }
  expect(roster[0].filter((o) => matches(o, 'Water.org'))).toEqual([roster[0][1]])
  expect(matches(roster[4][1], 'refugees')).toBeTruthy()
  expect(matches(roster[0][1], 'ripple effect')).toBeTruthy()
})

test('a work can be saved, reopened, filtered, visited and removed independently of organization hearts', async ({
  page,
}) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  const by = (name: string) => page.getByLabel(name, { exact: true })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/?lite=1')
  await page.getByRole('link', { name: 'Art Room' }).click()
  await expect(page.locator('.roomLine')).toContainText('/ 270')
  await by('Filter artworks by cause').selectOption('ocean')
  await expect(page.locator('.roomLine')).toContainText('/ 030')
  await by('Next artwork').click()
  const print = exhibition.filter((p) => p.org.which === 8)[1]
  await expect(page.locator('.roomStory h1')).toHaveText(print.org.series)
  await by('Save artwork').click()
  await expect(by('Saved artworks')).toContainText('1')
  await page.reload()
  await expect(by('Remove saved artwork')).toBeVisible()
  await by('Saved artworks').click()
  await expect(by('Next artwork')).toBeDisabled()
  await page.getByRole('link', { name: 'View collection' }).click()
  await expect(page.locator('h1')).toHaveText(print.org.name)
  await expect(page.locator('.workStrip button').nth(print.work)).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(by('Save organization')).toHaveAttribute('aria-pressed', 'false')
  await expect(by('Remove saved artwork')).toBeVisible()
  await by('Art Room').click()
  await expect(by('Saved artworks')).toHaveAttribute('aria-pressed', 'true')
  await by('Remove saved artwork').click()
  await expect(page.locator('.emptyRoom')).toBeVisible()
  await page.getByText('Explore artworks').click()
  await expect(page.locator('.roomLine')).toContainText('/ 270')
  expect(errors).toEqual([])
})

test('keyboard, range, full screen, deep links and the small phone layout', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(shopURL(0, roster[0][0].id) + '?art=2')
  await expect(page.locator('.artMain strong')).toHaveText('Flow State')
  await page.locator('.toRoom').click()
  await expect(page).toHaveURL(new RegExp('piece=' + artKey(roster[0][0], 2)))
  await page.getByRole('slider').press('End')
  await expect(page.locator('.roomLine')).toContainText('270 / 270')
  await expect(page.locator('.roomStory h1')).toHaveText(exhibition.at(-1)!.org.series)
  await page.locator('.roomWork').click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.keyboard.press('ArrowRight')
  await expect(page.locator('dialog strong')).toHaveText(exhibition[0].org.series)
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await page.setViewportSize({ width: 320, height: 568 })
  await expect(page.getByLabel('Filter artworks by cause')).toBeInViewport()
  await page.getByLabel('Close Art Room').click()
  await expect(page.locator('.artMain strong')).toHaveText('Flow State')
})
