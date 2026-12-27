import { chromium } from '@playwright/test'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'

const url = pathToFileURL(process.argv[2] || 'out/HappyWorld-Preview.html').href
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  args: [
    '--use-gl=angle',
    '--enable-webgl',
    '--ignore-gpu-blocklist',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
  ],
})
try {
  for (const mobile of [true, false]) {
    const p = await browser.newPage({
      viewport: mobile ? { width: 390, height: 844 } : { width: 1280, height: 800 },
      reducedMotion: mobile ? 'reduce' : 'no-preference',
      offline: true,
    })
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    p.on('requestfailed', (r) => errors.push(r.url().slice(0, 120)))
    p.setDefaultTimeout(17000)
    const atHome = async () => {
      await p.waitForSelector(mobile ? '.world.ready.lite' : '.world.ready:not(.lite) canvas')
      assert.equal(await p.title(), 'HappyWorld — Art for Humanity')
      assert.equal(await p.evaluate(() => scrollY), 0)
    }
    await p.goto(url)
    await atHome()
    await p.evaluate(() => (window.savedDocument = document))
    await p.locator('nav .soulLink').click()
    await p.waitForSelector('.sHero')
    assert.equal(await p.title(), 'Soul — HappyWorld')
    assert.equal(p.url(), url + '#soul')
    await p.getByRole('button', { name: 'Spin the HappyWorld logo' }).click()
    await p.getByText('Begin practice').click()
    await p.getByText('Start breathing').click()
    await p.getByText('Inhale', { exact: true }).first().waitFor()
    await p.locator('#stretch').scrollIntoViewIfNeeded()
    await p.getByRole('button', { name: 'Shoulders', exact: true }).click()
    assert.ok(
      await p.locator('.posePanel img').evaluate(async (i) => {
        await i.decode()
        return i.naturalWidth === 512
      }),
    )
    await p.getByText('Explore the store').click()
    await p.getByRole('dialog').waitFor()
    await p.keyboard.press('Escape')
    await p.waitForSelector('dialog', { state: 'detached' })
    await p.locator('.sEnd .brand').click()
    await atHome()
    await p.getByRole('button', { name: 'All causes' }).click()
    await p
      .locator('.entry img')
      .first()
      .evaluate(async (i) => i.decode())
    await p.locator('.entry').first().click()
    await p.locator('.orgLine').first().waitFor()
    assert.equal(p.url(), url + '#causes/water')
    assert.equal(await p.locator('.orgLine').count(), 10)
    await p.getByRole('searchbox').fill('Water.org')
    await p.locator('.orgLine').click()
    await p.locator('.largePrint').waitFor()
    assert.equal(p.url(), url + '#causes/water/water-org')
    assert.equal(await p.locator('h1').textContent(), 'Water.org')
    assert.equal(await p.locator('.workStrip canvas').count(), 3)
    await p.getByLabel('Show The Source').click()
    await p.locator('.largePrint').click()
    await p.getByRole('dialog').waitFor()
    await p.keyboard.press('Escape')
    await p.waitForSelector('dialog', { state: 'detached' })
    await p.goBack()
    await p.locator('.orgLine').first().waitFor()
    await p.goBack()
    await atHome()
    await p.locator('nav .soulLink').click()
    await p.locator('.sHero').waitFor()
    await p.goBack()
    await atHome()
    await p.goForward()
    await p.locator('.sHero').waitFor()
    await p.locator('nav a[href="#home"]').click()
    await atHome()
    if (mobile) {
      await p.locator('.browseRoom').click()
      await p.locator('.roomWork').waitFor()
      await p.getByLabel('Filter artworks by cause').selectOption('health')
      await p.getByLabel('Save artwork', { exact: true }).click()
      await p.getByRole('link', { name: 'View collection' }).click()
      await p.locator('.orgStore').waitFor()
      assert.equal(await p.locator('h1').innerText(), 'Direct Relief')
      await p.locator('.toRoom').click()
      await p.getByLabel('Saved artworks').click()
      await p.getByLabel('Remove saved artwork', { exact: true }).click()
      await p.locator('.emptyRoom').waitFor()
      await p.locator('.roomCommunity').getByText('Drop art').click()
      await p.getByLabel('Artist handle').fill('demo_artist')
      await p.getByText('Create local profile').click()
      await p.getByLabel('Choose artwork').setInputFiles('public/art/0.webp')
      await p.locator('.stDrop img').waitFor()
      await p.getByLabel('Artwork title').fill('Local water study')
      await p.getByLabel('Beneficiary').selectOption('site')
      await p.getByLabel('Charity website').fill('example.org')
      await p.locator('[name=cause]').selectOption('water')
      await p.getByLabel('Proposed price').fill('50')
      await p.getByLabel('Charity share').fill('90')
      await p.getByRole('checkbox').check()
      await p.getByText('Save local preview').click()
      await p.getByText('See charity page').click()
      await p.getByLabel('Open Local water study').waitFor()
      assert.equal(await p.locator('h1').innerText(), 'example.org')
      await p.locator('.stTabs').getByText('New charities').click()
      await p.getByLabel('Open Local water study').click()
      await p.locator('.stDetail .stBy').click()
      await p.getByRole('heading', { name: '@demo_artist' }).waitFor()
      await p.getByLabel('Open Local water study').waitFor()
      assert.equal(await p.locator('h1').innerText(), '@demo_artist')
      await p.locator('.stTabs').getByText('Drop art').click()
      await p.locator('.stTop').getByText('Switch profile').click()
      await p.getByLabel('Artist handle').fill('second_artist')
      await p.getByText('Create local profile').click()
      await p.getByLabel('Choose artwork').setInputFiles('public/art/2.webp')
      await p.locator('.stDrop img').waitFor()
      await p.getByLabel('Artwork title').fill('Second work')
      await p.getByLabel('Beneficiary').selectOption('site-example.org')
      await p.getByLabel('Proposed price').fill('10')
      await p.getByLabel('Charity share').fill('100')
      await p.getByRole('checkbox').check()
      await p.getByText('Save local preview').click()
      await p.getByText('See charity page').click()
      await p.getByRole('heading', { name: 'example.org', exact: true }).waitFor()
      assert.equal(await p.locator('.stGrid .stArt').count(), 2)
      await p.locator('.stTop .brand').click()
      await atHome()
    }
    await p.getByRole('link', { name: 'Find a charity' }).click()
    await p.locator('.finder').waitFor()
    assert.equal(p.url(), url + '#find')
    await p.getByText('Wells in Africa', { exact: true }).click()
    await p.getByLabel('Compare The Water Project', { exact: true }).click()
    await p.getByLabel('Compare Water for Good', { exact: true }).click()
    await p.getByText('Compare 2', { exact: true }).click()
    await p.getByRole('dialog').waitFor()
    assert.equal(await p.getByRole('columnheader').count(), 2)
    await p.keyboard.press('Escape')
    await p.waitForSelector('dialog', { state: 'detached' })
    await p.locator('.fTray').getByText('Clear', { exact: true }).click()
    await p.getByRole('searchbox').fill('water loans')
    await p.getByRole('heading', { name: 'Water.org', exact: true }).waitFor()
    assert.equal(await p.getByText('View collection').getAttribute('href'), '#causes/water/water-org')
    await p.getByText('Track search', { exact: true }).click()
    await p.getByRole('dialog').waitFor()
    await p.getByLabel('Delete search water loans').click()
    await p.keyboard.press('Escape')
    await p.waitForSelector('dialog', { state: 'detached' })
    await p.locator('.fTop .brand').click()
    await atHome()
    assert.equal(await p.evaluate(() => window.savedDocument === document), true)
    assert.deepEqual(errors, [])
    console.log(
      mobile ? 'Phone' : 'Desktop',
      'passed offline navigation, exercises, store, gallery, collections, finder, tracking, history and return to home',
    )
    await p.close()
  }
} finally {
  await browser.close()
}
