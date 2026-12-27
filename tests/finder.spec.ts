import { test, expect } from '@playwright/test'
import { organizations } from '../src/catalog'
import { causes } from '../src/causes'
import { programs } from '../src/programs'
import { changes, empty, search, track } from '../src/match'

test('every featured program can be found by name and within its own cause', () => {
  expect(Object.keys(programs).sort()).toEqual(organizations.map((o) => o.id).sort())
  for (const org of organizations) {
    const p = programs[org.id]
    expect(p.how.length).toBeGreaterThan(0)
    expect(p.who.length).toBeGreaterThan(0)
    if (p.evidence) expect(new URL(p.evidence.url).protocol).toBe('https:')
    expect(search({ ...empty, q: org.name }).map((h) => h.org.id)).toEqual([org.id])
  }
  for (const c of causes) expect(search({ ...empty, cause: c.id })).toHaveLength(10)
})

test('program details differentiate donors looking within one broad cause', () => {
  const top = (q: string) => search({ ...empty, q })[0]?.org.id
  expect(top('disaster relief water')).toBe('water-mission')
  expect(top('well repair in Kenya')).toBe('water-project')
  expect(top('I want to help children get clean water in Africa')).toBe('water-project')
  expect(search({ ...empty, q: 'water loans' }).map((h) => h.org.id)).toEqual(['water-org'])
  expect(top('refugee legal aid')).toBe('hias')
  expect(top('ocean plastic')).toBe('ocean-cleanup')
  expect(top('school meals')).toBe('marys-meals')
  expect(top('elderly meal delivery')).toBe('meals-on-wheels')
  expect(top('kids cleft surgery')).toBe('operation-smile')
  expect(top('wells in Atlantis')).toBeUndefined()
  const picks = search({
    ...empty,
    cause: 'water',
    how: ['crisis', 'build'],
    who: ['displaced', 'communities'],
  })
  expect(picks[0].org.id).toBe('water-mission')
  expect(picks[0].priorities).toBe(4)
  expect(picks.every((x) => x.approach.length && x.audience.length)).toBe(true)
})

test('tracked search changes are relative to the last review', () => {
  const w = track({ ...empty, q: 'wells in Africa' })
  expect(changes(w).count).toBe(0)
  delete w.seen['water-project']
  w.seen['water-for-good'].summary = 'prior version'
  w.seen.old = { name: 'Old record', summary: 'removed' }
  expect(changes(w)).toEqual({
    added: ['The Water Project'],
    updated: ['Water for Good'],
    removed: ['Old record'],
    count: 3,
  })
})

test('open from home, compare across searches and review saved profiles after reload', async ({
  page,
}) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('/?lite=1')
  await page.getByRole('link', { name: 'Find a charity' }).click()
  await expect(page.locator('.fHead h2')).toHaveText('90 organizations')
  await expect(page.getByText('Track search', { exact: true })).toBeEnabled()
  const input = page.getByRole('searchbox')
  await input.fill('emergency water')
  await expect(page.locator('.fResult h3').first()).toHaveText('Water Mission')
  await page.getByLabel('Compare Water Mission', { exact: true }).click()
  await input.fill('water loans')
  await expect(page.getByText('Program source')).toHaveAttribute('href', 'https://water.org/faq/')
  await expect(page.getByText('View collection')).toHaveAttribute('href', '/causes/water/water-org')
  await page.getByLabel('Compare Water.org', { exact: true }).click()
  await page.getByRole('button', { name: 'Compare 2', exact: true }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByRole('columnheader')).toHaveCount(2)
  await expect(dialog).toContainText('WaterCredit')
  await dialog.getByLabel('Save Water.org', { exact: true }).click()
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  expect(await page.evaluate(() => localStorage.getItem('hw-tracked-v1'))).toBeNull()
  expect(page.url()).toMatch(/\/find$/)
  await page.getByText('Track search', { exact: true }).click()
  await expect(dialog).toContainText('No directory changes')
  await page.evaluate(() => {
    const key = 'hw-tracked-v1'
    const data = JSON.parse(localStorage.getItem(key)!)
    data[0].seen['water-org'].summary = 'previous'
    localStorage.setItem(key, JSON.stringify(data))
  })
  await page.reload()
  await page.getByText('1 updated').click()
  await expect(dialog).toContainText('Updated profiles — Water.org')
  await expect(dialog).toContainText('Saved organizations · 1')
  await dialog.getByText('Mark reviewed').click()
  await expect(dialog).toContainText('No directory changes')
  await dialog.getByRole('button', { name: 'water loans', exact: true }).click()
  await expect(input).toHaveValue('water loans')
  await page.getByText('Tracking', { exact: true }).click()
  await dialog.getByLabel('Delete search water loans').click()
  await expect(dialog).toContainText('Tracked searches · 0')
  expect(errors).toEqual([])
})

test('mobile filters from a category, compare three, then recover from an empty search', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 780 })
  await page.goto('/causes/water')
  await page.getByRole('link', { name: 'Compare organizations' }).click()
  await expect(page.getByRole('combobox', { name: 'Cause', exact: true })).toHaveValue('water')
  await page.getByRole('button', { name: 'Filters', exact: true }).click()
  await page.getByLabel('Emergency response').check()
  await page.getByLabel('Displaced people').check()
  await page.locator('.fApply .fPill').click()
  await expect(page.locator('.fResult h3')).toHaveText('Water Mission')
  await page.locator('.fCriteria button').click()
  const compare = page.locator('.fActions button')
  for (const i of [0, 1, 2]) await compare.nth(i).click()
  await expect(compare.nth(3)).toBeDisabled()
  await page.getByRole('button', { name: 'Compare 3', exact: true }).click()
  await expect(page.getByRole('columnheader')).toHaveCount(3)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360)
  await page.keyboard.press('Escape')
  await page.locator('.fTray').getByText('Clear', { exact: true }).click()
  await page.getByRole('searchbox').fill('no match here')
  await page.getByText('Show all organizations').click()
  await expect(page.locator('.fHead h2')).toHaveText('90 organizations')
})
