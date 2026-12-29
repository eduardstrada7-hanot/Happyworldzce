// Regenerate the reduced-motion artwork from the same mesh as the live gallery.
// Run with node scripts/render-vine.mjs before rebuilding the single-file preview.
import { build } from 'esbuild'
import { chromium } from '@playwright/test'
import sharp from 'sharp'
import { writeFile } from 'node:fs/promises'

const { outputFiles } = await build({
  bundle: true,
  minify: true,
  write: false,
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      import { makeVine } from './src/vine'
      import { Scene, PerspectiveCamera, WebGLRenderer } from 'three'
      const renderer = new WebGLRenderer({ alpha: true, antialias: true })
      renderer.setSize(1800, 1350)
      const camera = new PerspectiveCamera(45.23973, 4/3, .1, 80)
      camera.position.z = 19.2
      const scene = new Scene()
      const vine = makeVine(false)
      vine.rotation.y = .1
      scene.add(vine)
      renderer.render(scene,camera)
      window.vineArt = renderer.domElement.toDataURL('image/png')
      renderer.dispose()
    `,
  },
})
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  args: ['--enable-webgl', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage({ offline: true })
  await page.addScriptTag({ content: outputFiles[0].text })
  const image = await page.evaluate(() => window.vineArt)
  const data = Buffer.from(image.split(',')[1], 'base64')
  const output = await sharp(data).resize(1440).webp({ quality: 87, alphaQuality: 82 }).toBuffer()
  if (output.length < 10000) throw Error('The vine did not render.')
  await writeFile('public/art/vine.webp', output)
} finally {
  await browser.close()
}
