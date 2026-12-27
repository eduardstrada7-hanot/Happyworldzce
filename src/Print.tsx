import { useEffect, useRef } from 'react'
import { artKey, imagePath, releases, titles, type Organization } from './catalog'

// One seed per organization and print keeps the composition stable across sessions.
const tau = Math.PI * 2
const hues = [195, 352, 155, 326, 268, 39, 224, 335, 181]
const sheets = new Map<string, HTMLImageElement>()
function crystalSheet(position: number) {
  const path = position === 1 ? '/collections/worlds.webp' : '/collections/crystals.webp'
  let sheet = sheets.get(path)
  if (!sheet) {
    sheet = new Image()
    sheet.src = imagePath(path)
    sheets.set(path, sheet)
  }
  return sheet
}
function paint(canvas: HTMLCanvasElement, org: Organization, work: number, size: number) {
  const c = canvas.getContext('2d', { alpha: false, willReadFrequently: true })
  if (!c) return
  const ctx = c
  const { which, position } = org
  canvas.width = canvas.height = size
  ctx.scale(size / 1000, size / 1000)
  let seed = (org.seed * 83741 + work * 1741) >>> 0
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const h = hues[which] + [0, 11, -24, 32, -12, 4, 19, -32, 15, -6][position]
  const secondary = h + [62, 120, -80, -51, 180, 215, -137, 42, 169, 85][position]
  const tone = (hue: number, l: number, a = 1) => 'hsla(' + hue + ',88%,' + l + '%,' + a + ')'
  function dot(x: number, y: number, r: number, color: string) {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.arc(x, y, r, 0, tau)
    ctx.fill()
  }
  function halo(x: number, y: number, r: number, hue: number, light: number, strength: number) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, tone(hue, light, strength))
    g.addColorStop(1, tone(hue, light, 0))
    ctx.fillStyle = g
    ctx.fillRect(x - r, y - r, 2 * r, 2 * r)
  }
  function stars(count: number, height = 1000) {
    for (let i = 0; i < count; i++) {
      const x = random() * 1000,
        y = random() * height,
        r = 0.5 + random() ** 8 * 2.25
      dot(x, y, r, tone(random() * 110 + 175, 92, random() * 0.75 + 0.18))
      if (i % 23 === 0) {
        halo(x, y, r * 14, h, 75, 0.44)
        ctx.fillStyle = '#fffbd8c9'
        ctx.fillRect(x - 0.5, y - r * 4, 1, 8 * r)
        ctx.fillRect(x - r * 4, y - 0.5, 8 * r, 1)
      }
    }
  }
  ctx.fillStyle = '#020412'
  ctx.fillRect(0, 0, 1000, 1000)
  ctx.globalCompositeOperation = 'screen'
  halo(350 + random() * 380, 250 + random() * 300, 650, h, 36, 0.46)
  halo(random() * 1010, random() * 930, 590, secondary, 30, 0.45)
  if (work === 0 && position === 1) {
    const image = crystalSheet(position)
    const side = image.naturalWidth / 3
    ctx.globalCompositeOperation = 'source-over'
    ctx.drawImage(
      image,
      (which % 3) * side + 1,
      Math.floor(which / 3) * side + 1,
      side - 2,
      side - 2,
      0,
      0,
      1000,
      1000,
    )
    return
  }
  if (work === 0) {
    stars(1250)
    const petals = 6 + position
    ctx.translate(500, 500)
    ctx.rotate(position * 0.18)
    for (let i = 0; i < petals; i++) {
      ctx.rotate(tau / petals)
      for (let t = 0; t < 17; t++) {
        ctx.beginPath()
        ctx.ellipse(0, 240, 105 + position * 2 + t * 2, 233 - t * 3, Math.sin(t * 0.11) * 0.45, 0, tau)
        ctx.strokeStyle = tone(t < 3 ? 42 : secondary, 75, 0.12 + t * 0.008)
        ctx.lineWidth = t < 2 ? 1.9 : 1
        ctx.stroke()
      }
      dot(0, 475, 4, '#fff0ba')
      halo(0, 475, 19, 38, 70, 0.75)
    }
    const gold = 'rgba(255,229,173,.8)'
    for (const r of [319, 330, 389, 445, 463]) {
      ctx.strokeStyle = r === 330 ? gold : tone(h, 84, 0.64)
      ctx.lineWidth = 1.2
      ctx.beginPath()
      ctx.arc(0, 0, r, 0, tau)
      ctx.stroke()
    }
    for (let i = 0; i < 180; i++) {
      ctx.rotate(tau / 180)
      ctx.fillStyle = gold
      ctx.fillRect(0, 448, i % 5 === 0 ? 2 : 1, i % 5 === 0 ? 12 : 5)
    }
    ctx.rotate(-position * 0.18)
    ctx.globalCompositeOperation = 'source-over'
    dot(0, 0, 318, '#030513')
    ctx.globalCompositeOperation = 'screen'
    halo(0, 5, 343, h, 44, 0.59)
    halo(30, 50, 255, secondary, 35, 0.5)
    for (let i = 0; i < 270; i++) {
      const a = random() * tau,
        r = random() * 310
      dot(Math.cos(a) * r, Math.sin(a) * r, random() * 1.5, tone(h, 94, random()))
    }
    const sheet = crystalSheet(position)
    const side = sheet.naturalWidth / 3
    const dimension = which === 2 ? 510 : 554
    ctx.drawImage(
      sheet,
      (which % 3) * side,
      Math.floor(which / 3) * side,
      side,
      side,
      -dimension / 2,
      -dimension / 2,
      dimension,
      dimension,
    )
  } else if (work === 1) {
    const horizon = 678
    const x = 290 + random() * 450,
      y = 320 + random() * 145,
      r = 106 + random() * 113
    const sky = ctx.createLinearGradient(0, 0, 0, horizon)
    sky.addColorStop(0, '#020417')
    sky.addColorStop(0.48, tone(h, 22))
    sky.addColorStop(0.86, tone(secondary, 63))
    sky.addColorStop(1, '#ffdda9')
    ctx.globalCompositeOperation = 'source-over'
    ctx.fillStyle = sky
    ctx.fillRect(0, 0, 1000, horizon)
    stars(1400, 580)
    ctx.globalCompositeOperation = 'screen'
    halo(x, y, r * 2.3, secondary, 68, 0.85)
    const moon = ctx.createLinearGradient(x - r, y - r, x + r, y + r)
    moon.addColorStop(0, '#fffbe3')
    moon.addColorStop(0.46, tone(secondary, 76))
    moon.addColorStop(1, tone(h, 55, 0.22))
    ctx.fillStyle = moon
    ctx.beginPath()
    ctx.arc(x, y, r, 0, tau)
    ctx.fill()
    ctx.save()
    ctx.clip()
    for (let n = 0; n < 4800; n++) {
      const a = random() * tau,
        d = random() ** 0.5 * r
      dot(x + d * Math.cos(a), y + d * Math.sin(a), random() ** 6 * 14 + 0.6, '#fff2da13')
    }
    ctx.restore()
    for (let i = 0; i < 3; i++) {
      ctx.strokeStyle = '#fff6dc99'
      ctx.lineWidth = 1 + i / 2
      ctx.beginPath()
      ctx.ellipse(x, y, r * (1.6 + i * 0.1), r * 0.18 + i * 6, (position - 4) * 0.17 - 0.2, 0, tau)
      ctx.stroke()
    }
    dot(x > 500 ? x - 300 : x + 300, 150 + random() * 65, random() * 38 + 15, '#fff4c9')
    ctx.globalCompositeOperation = 'source-over'
    for (let k = 0; k < 7; k++) {
      const phase = random() * 10,
        roughness = 24 + random() * 60
      let noise = 0
      ctx.beginPath()
      ctx.moveTo(0, horizon)
      for (let px = 0; px <= 1000; px++) {
        noise = noise * 0.97 + (random() - 0.5) * 9
        const m = Math.abs(px - x) / 700
        const py =
          450 +
          k * 37 -
          m * (186 - k * 11) +
          Math.sin(px / 125 + phase) * roughness +
          Math.sin(px / 28 + phase) * 13 +
          noise
        ctx.lineTo(px, Math.min(horizon - 1, py))
      }
      ctx.lineTo(1000, horizon)
      ctx.closePath()
      const g = ctx.createLinearGradient(0, 340 + k * 39, 0, horizon)
      g.addColorStop(0, tone(h + k * 4, 24 - k * 3))
      g.addColorStop(1, tone(secondary, 65 - k * 9))
      ctx.fillStyle = g
      ctx.fill()
    }
    // Keep a fixed copy of the sky so each reflection scanline reads from a separate source.
    const skyCopy = document.createElement('canvas')
    skyCopy.width = size
    skyCopy.height = Math.ceil((size * horizon) / 1000)
    skyCopy.getContext('2d', { willReadFrequently: true })!.drawImage(canvas, 0, 0)
    const scale = size / 1000
    ctx.globalAlpha = 0.87
    for (let n = 0; n < Math.ceil(size * (1 - horizon / 1000)); n++) {
      const d = n / scale,
        off = (random() - 0.5) * (6 + d * 0.26)
      ctx.drawImage(
        skyCopy,
        0,
        Math.floor((horizon - d * 1.17 - 3) * scale),
        size,
        1,
        off,
        horizon + d,
        1000,
        1 / scale + 1,
      )
    }
    ctx.globalAlpha = 1
    for (let i = 0; i < 860; i++) {
      const extent = random() ** 2 * 315
      ctx.fillStyle = tone(41, 84, random() * 0.75)
      ctx.fillRect(x + (random() - 0.5) * (50 + extent), horizon + extent, random() * 32, 1.1)
    }
    const vignette = ctx.createLinearGradient(0, horizon, 0, 1000)
    vignette.addColorStop(0, '#02011100')
    vignette.addColorStop(1, '#030518b5')
    ctx.fillStyle = vignette
    ctx.fillRect(0, horizon, 1000, 330)
  } else {
    stars(850)
    ctx.translate(500, 500)
    ctx.rotate(random() * tau)
    const petals = 3 + (org.seed % 6),
      twist = 1 + (position % 4),
      phase = random() * tau
    const strands = size < 240 ? 96 : 430
    const segments = size < 240 ? 160 : 380
    for (let n = 0; n < strands; n++) {
      const q = n / strands
      const hue = h + (secondary - h) * Math.sin(q * 3)
      ctx.beginPath()
      for (let m = 0; m <= segments; m++) {
        const a = (m * tau) / segments
        const u = a * petals + phase + q * 2.7
        const r = 258 + 88 * Math.cos(u) + 66 * Math.sin(a * twist + q * 5) + 51 * Math.sin(u + q * 6)
        const x = r * Math.cos(a) + 52 * Math.sin(2 * a + phase + q * 4)
        const y = r * Math.sin(a) + 54 * Math.cos(u + q * 5)
        if (!m) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
        if (size > 240 && random() > 0.995) {
          ctx.fillStyle = tone(hue, 82, 0.75)
          ctx.fillRect(x + random() * 22, y + random() * 22, 1.7, 1.7)
        }
      }
      ctx.strokeStyle = tone(hue, 58 + 28 * Math.sin(q * 23), 0.09 + (n % 37 === 0 ? 0.6 : 0.06))
      ctx.lineWidth = size < 240 ? 1.9 : n % 37 === 0 ? 1.7 : 1.18
      ctx.stroke()
    }
    halo(0, 0, 182, h, 39, 0.65)
    dot(0, 0, 7, '#fff6d7')
  }
}

type ArtProps = { org: Organization; work: number; size: number; crossfade?: boolean }

function Print({ org, work, size, crossfade }: ArtProps) {
  const ref = useRef<HTMLCanvasElement>(null)
  const previous = useRef<HTMLCanvasElement>(null)
  const painted = useRef(false)
  useEffect(() => {
    const canvas = ref.current!
    const copy = previous.current
    let live = true
    let fade: Animation | undefined

    function draw(which = work) {
      if (!live) return
      // Keep the old painting until the atlas has decoded. Only the main
      // exhibit needs a temporary second layer, and never in reduced motion.
      const blend = copy && painted.current && !matchMedia('(prefers-reduced-motion: reduce)').matches
      if (blend) copy.getContext('2d')?.drawImage(canvas, 0, 0, copy.width, copy.height)
      paint(canvas, org, which, size)
      painted.current = true
      if (blend)
        fade = copy.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 360, easing: 'ease-out' })
    }
    if (work === 0) {
      const atlas = crystalSheet(org.position)
      if (atlas.complete && atlas.naturalWidth) draw()
      else
        atlas.decode().then(
          () => draw(),
          () => draw(1),
        )
    } else draw()
    return () => {
      live = false
      fade?.cancel()
    }
  }, [org, work, size])
  return (
    <>
      <canvas
        width={size}
        height={size}
        role="img"
        ref={ref}
        aria-label={org.series + ' — ' + titles[org.which][work]}
      />
      {crossfade && (
        <canvas aria-hidden="true" width={640} height={640} className="lastPrint" ref={previous} />
      )}
    </>
  )
}

export function Art(props: ArtProps) {
  const { org, work } = props
  const release = releases[artKey(org, work)]
  return release?.image ? (
    <img alt={titles[org.which][work]} src={imagePath(release.image)} />
  ) : (
    <Print {...props} />
  )
}
