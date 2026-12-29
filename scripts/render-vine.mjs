// Regenerate the reduced-motion artwork from the live root and vine meshes.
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
      import { desktopRootHeight, makeRoots, makeVine } from './src/vine'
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
      scene.remove(vine)
      const roots = makeRoots(false)
      roots.scale.y = desktopRootHeight
      renderer.setSize(1440,1440)
      camera.position.z = 12
      camera.aspect = 1
      camera.updateProjectionMatrix()
      scene.add(roots)
      renderer.render(scene,camera)
      window.rootArt = renderer.domElement.toDataURL('image/png')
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
  for (const name of ['root', 'vine']) {
    const image = await page.evaluate((n) => window[n + 'Art'], name)
    const data = Buffer.from(image.split(',')[1], 'base64')
    const output = await sharp(data)
      .resize(name === 'root' ? 1120 : 1440)
      .webp({ quality: 87, alphaQuality: 82 })
      .toBuffer()
    if (output.length < 10000) throw Error('Failed to render ' + name)
    await writeFile('public/art/' + name + '.webp', output)
  }
} finally {
  await browser.close()
}
