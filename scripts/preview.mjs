import { build } from 'esbuild'
import { readFileSync, readdirSync, mkdirSync, writeFileSync } from 'node:fs'
import { basename } from 'node:path'

const data = (path, type) => 'data:' + type + ';base64,' + readFileSync(path).toString('base64')
const icon = data('app/icon.svg', 'image/svg+xml')
const images = {}
for (const group of ['art', 'soul', 'collections']) {
  for (const name of readdirSync('public/' + group).filter((n) => n.endsWith('.webp'))) {
    const path = '/' + group + '/' + name
    images[path] = data('public' + path, 'image/webp')
  }
}
// Use the same optimized Tailwind styles and local fonts as the Next production build.
const cssPath = '.next/static/css/'
const styles = readdirSync(cssPath)
  .filter((n) => n.endsWith('.css'))
  .map((n) => readFileSync(cssPath + n, 'utf8'))
  .sort((a, b) => Number(b.includes(':root')) - Number(a.includes(':root')))
  .join('\n')
  .replace(/url\(([^)]+)\)/g, (_, raw) => {
    const url = raw.replace(/['"]/g, '')
    if (url.startsWith('data:')) return 'url(' + url + ')'
    if (/\.woff2?$/.test(url))
      return 'url(' + data('.next/static/media/' + basename(url), 'font/' + url.split('.').pop()) + ')'
    const src = url === '/icon.svg' ? icon : images[url]
    if (!src) throw Error('Missing CSS asset ' + url)
    return 'url(' + src + ')'
  })

// Inline route links and the WebGL assets without changing the hosted site.
const offline = {
  name: 'offline',
  setup(builder) {
    builder.onLoad({ filter: /[\\/](page|Practice|Stage|dialogs)\.tsx$/ }, ({ path }) => {
      let src = readFileSync(path, 'utf8')
      src = src
        .replace("import dynamic from 'next/dynamic'", "import Stage from '../src/Stage'")
        .replace(/^const Stage = dynamic.*$/m, '')
        .replace("import './soul.css'", '')
        .replaceAll('href="/"', 'href="#home"')
        .replaceAll('href="/soul"', 'href="#soul"')
        .replace('location.pathname + location.search', "'#soul'")
        .replace(
          /^const maps = .*$/m,
          "const maps=[__files['/art/tree.webp'],...causes.map((_,i)=>__files['/art/'+i+'.webp'])]",
        )
        .replaceAll(
          /'url\(\/art\/' \+ (current|idx) \+ '\.webp\)'/g,
          "'url('+__files['/art/'+$1+'.webp']+')'",
        )
        .replace("'/soul/stretch-' + index + '.webp'", "__files['/soul/stretch-'+index+'.webp']")
        // No server directory API exists in a downloaded file. Keep the public search link.
        .replace(
          /function MoreResults[\s\S]*?export function Directory/,
          `function MoreResults(){return <a className="external" href="https://www.every.org/search" {...external}>Browse nonprofits on Every.org <ArrowUpRight size={16}/></a>}
        export function Directory`,
        )
      return { contents: src, loader: 'tsx' }
    })
  },
}
const built = await build({
  entryPoints: ['scripts/preview.jsx'],
  bundle: true,
  format: 'iife',
  platform: 'browser',
  target: 'es2020',
  minify: true,
  legalComments: 'inline',
  write: false,
  jsx: 'automatic',
  plugins: [offline],
  define: {
    'process.env.NODE_ENV': '"production"',
    'process.env.NEXT_PUBLIC_CONTACT_EMAIL': 'undefined',
  },
})
const script = built.outputFiles[0].text.replace(/<\/script/gi, '<\\/script')
// Both stills are embedded in CSS. Avoid second copies in the JavaScript image map.
delete images['/art/root.webp']
delete images['/art/vine.webp']
const file = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>HappyWorld — Art for Humanity</title><link rel="icon" href="${icon}"><style>${styles}</style></head><body><div id="web"></div><script>const __files=${JSON.stringify(images)};${script}</script></body></html>`
mkdirSync('out', { recursive: true })
writeFileSync('out/HappyWorld-Preview.html', file)
console.log('Created out/HappyWorld-Preview.html')
