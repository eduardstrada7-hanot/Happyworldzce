import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { useTexture } from '@react-three/drei'
import { Bloom, EffectComposer } from '@react-three/postprocessing'
import * as T from 'three'
import { type Journey, causes, clamp, smooth, first, last, lab, finale, end } from './causes'
import { cardMaterial, labelTexture } from './materials'
import { makeParticles, makeTree } from './particles'
import { labSpace, portal, orbits } from './sculptures'
import { desktopRootHeight, makeRoots, makeVine } from './vine'

type Props = {
  obscured: boolean
  path: Journey
  open: (n: number) => void
  loaded: () => void
  fail: () => void
}
const maps = ['/art/tree.webp', ...causes.map((_, i) => '/art/' + i + '.webp')]
const tints = causes.map((c) => new T.Color(c.hue))
function build(textures: T.Texture[], low: boolean) {
  const root = new T.Group()
  textures.forEach((tex) => {
    tex.colorSpace = T.SRGBColorSpace
  })
  const tree = makeTree(textures[0], low),
    dust = makeParticles(low),
    orbit = orbits()
  const roots = makeRoots(low),
    vine = makeVine(low),
    gate = portal(),
    room = labSpace()
  const plane = new T.PlaneGeometry(1, 1)
  const cards = causes.map((c, i) => {
    const mesh = new T.Mesh(plane, cardMaterial(textures[i + 1], labelTexture(c.title)))
    mesh.raycast = function (raycaster, hits) {
      if (this.visible) T.Mesh.prototype.raycast.call(this, raycaster, hits)
    }
    mesh.userData.index = i
    mesh.renderOrder = 5
    root.add(mesh)
    return mesh
  })
  root.add(tree.tree, dust, orbit.group, roots, vine, gate.group, room.chamber)
  // Only the canopy and panels are selectable. Skip expensive intersection
  // checks against the point clouds and the glass geometry on pointer moves.
  root.traverse((obj) => {
    if (
      obj instanceof T.Points ||
      (obj instanceof T.Mesh && obj.userData.index === undefined && obj.material !== tree.bark)
    )
      obj.raycast = () => {}
  })
  function dispose() {
    root.traverse((obj) => {
      if (obj instanceof T.Mesh || obj instanceof T.Points) {
        obj.geometry.dispose()
        obj.material.dispose()
      }
    })
    cards.forEach((c) => c.material.uniforms.caption.value.dispose())
  }
  return { root, tree, dust, orbit, roots, vine, gate, room, cards, dispose }
}
type State = ReturnType<typeof build>
const mix = T.MathUtils.lerp
function placeCards(
  p: number,
  w: number,
  compact: boolean,
  amount: number,
  time: number,
  path: Journey,
  world: State,
) {
  const { vine, cards } = world
  vine.visible = amount > 0.001
  const intro = 1 - smooth(first - 0.92, first, p),
    outro = smooth(last, lab - 0.1, p)
  const index = clamp(p - first, 0, cards.length - 1)
  const width = compact ? w * 0.76 : Math.min(w * 0.505, 9.36)
  const height = compact ? width * 0.79 : Math.min(5.57, width * 0.63)
  const radius = compact ? w * 0.9 : Math.max(width * 1.18, w * 0.51)
  const offset = (outro - intro) * 10.2
  if (vine.visible) {
    // The leaves frame the active work while the stem winds between the cards.
    const depth = 0.72 * radius
    const size = (12 + depth) / 19.2
    const spread = Math.min(w / 12, 1.12)
    vine.position.set(0, offset * 0.83 + 0.14 * Math.sin(index * 1.5), -depth)
    vine.scale.set(spread, size * (compact ? 0.87 : 1), spread)
    vine.rotation.set(
      0.025,
      0.13 * Math.sin(time * 0.41) + index * 0.51,
      0.034 * Math.sin(index + time * 0.18),
    )
    vine.material.uniforms.opacity.value = amount
    vine.material.uniforms.uTime.value = time
    vine.material.uniforms.accent.value.copy(world.dust.material.uniforms.accent.value)
  }
  cards.forEach((card, i) => {
    // The nearest turn of the helix keeps both neighbors visible at each end.
    const offsetIndex = i - index
    const d = offsetIndex - cards.length * Math.round(offsetIndex / cards.length)
    const angle = d * 0.925 + intro * 0.48 - outro * 0.48
    const focus = 1 - smooth(0, 1.9, Math.abs(d))
    const zoom = (card.userData.zoom =
      path.selected === i ? path.zoom : Math.min(card.userData.zoom || 0, path.zoom))
    const alpha = amount * (1 - smooth(1.16, 2.36, Math.abs(d))) * (1 - 0.54 * (path.zoom - zoom))
    card.visible = alpha > 0.01
    if (!card.visible) return
    // A pitched helix rather than a row of billboards. New art enters
    // below the horizon on the right. Old art rises and rolls away.
    const bob = Math.sin(time * 0.82 + i * 1.5) * 0.055
    card.position.set(
      radius * Math.sin(angle) * (1 - zoom),
      mix(offset - 1.96 * d + bob, 0, zoom),
      mix(radius * (Math.cos(angle) - 1), 3.8, zoom),
    )
    card.rotation.set(
      -0.055 + 0.025 * path.my * focus,
      (angle * 0.76 + 0.05 * path.mx * focus) * (1 - zoom),
      -0.028 * Math.cos(angle) + 0.012 * Math.sin(time * 0.5 + i),
    )
    card.scale.set(width, height, 1)
    const u = card.material.uniforms
    u.time.value = time
    u.focus.value = focus
    u.angle.value = angle
    u.alpha.value = alpha
    u.ratio.value = width / height
  })
}
function animate(
  world: State,
  path: Journey,
  w: number,
  time: number,
  dpr: number,
  small: boolean,
  h: number,
  arrival: number,
) {
  const { p, compact } = path
  const { tree, dust, orbit, roots, gate, room } = world
  const dissolve = smooth(0.05, 0.91, p)
  const gallery = smooth(1.14, 1.93, p) * (1 - smooth(last + 0.05, lab - 0.05, p))
  const gold = smooth(lab + 0.24, finale - 0.04, p),
    contact = smooth(finale, end, p)
  const i = clamp(p - first, 0, causes.length - 1)
  const u = dust.material.uniforms
  u.width.value = w
  u.dpr.value = dpr
  u.time.value = time
  u.p.value = p
  u.gallery.value = gallery
  u.gold.value = gold
  u.contact.value = contact
  u.compact.value = +compact
  u.burst.value = Math.sin(gold * Math.PI)
  u.boost.value = path.boost
  u.arrival.value = arrival
  u.accent.value.copy(tints[Math.floor(i)]).lerp(tints[Math.ceil(i)], i % 1)
  dust.geometry.setDrawRange(0, small ? 18500 : Infinity)
  tree.tree.visible = orbit.group.visible = p < 0.92
  if (tree.tree.visible) {
    const short = compact && h <= 740
    const size = compact ? Math.min(w * 0.86, short ? 4 : 4.5) : Math.min(w * 0.48, 8.5)
    const x = compact ? 0 : w * 0.216,
      y = compact ? (short ? 2 : 1.8) : -0.2
    const sway = path.paused ? 0 : Math.sin(time * 0.89) * 0.047
    tree.tree.position.set(x * (1 - dissolve), y + sway + 3.4 * dissolve, -0.52 + 2.5 * dissolve)
    tree.tree.scale.setScalar(size * (1 + 0.34 * smooth(0, 1, p)))
    tree.tree.rotation.set(
      -0.03 + path.my * 0.034,
      0.025 * Math.sin(time * 0.46) + path.mx * 0.085 + dissolve * 0.8,
      0,
    )
    tree.bark.uniforms.alpha.value = (1 - smooth(0.08, 0.74, p)) * (1 - arrival)
    tree.bark.uniforms.time.value = tree.firefly.uniforms.time.value = time
    tree.firefly.uniforms.unfold.value = Math.max(arrival, dissolve)
    tree.firefly.uniforms.dpr.value = dpr
    tree.firefly.uniforms.boost.value = tree.bark.uniforms.boost.value = path.boost
    orbit.group.scale.setScalar(size)
    orbit.group.position.set(x * (1 - dissolve), y - 0.09 * size, -0.9)
    orbit.lines.forEach((l, n) => {
      l.rotation.z = -0.34 + n * 0.27 + 0.1 * Math.sin(time * 0.18 + n) + dissolve * 2.3
      l.material.opacity = (1 - dissolve) * (n === 0 ? 0.41 : 0.25)
      const a = time * 0.17 + n * 2.63 + 0.21,
        r = 0.47 + n * 0.046
      const moon = orbit.moons[n]
      moon.position.set(r * Math.cos(a), r * Math.sin(a), 0)
      moon.material.opacity = 1 - dissolve
    })
  }
  // Scroll down the tree into the root system, then follow the central strand
  // into the climbing vine. All positions are reversible, even mid-transition.
  const below = smooth(0.24, 0.93, p)
  const climb = smooth(1.07, 1.85, p)
  const rootAlpha = smooth(0.27, 0.74, p) * (1 - smooth(1.28, 1.75, p))
  roots.visible = rootAlpha > 0.001
  if (roots.visible) {
    const short = compact && h <= 740
    const size = compact ? Math.min(short ? 0.425 : 0.465, w * 0.12) : desktopRootHeight
    // Keep the outer forks inside the gap between the headline and gallery link
    // even at the closest point of the idle turn.
    const spread = compact ? size : Math.min(1, w * 0.048)
    const x = compact ? 0 : mix(0.14, 0.05, below) * w
    const y = compact ? (short ? 2.55 : 2.35) : 0.12
    roots.position.set(x * (1 - climb), y - 4.7 * (1 - below) + climb * 6.6, -0.06 - climb * 2.5)
    roots.scale.set(spread, size, spread)
    roots.rotation.set(
      0.04 * Math.cos(time * 0.4),
      1.38 * (1 - below) + 0.2 * Math.sin(time * 0.32) + climb * 0.76,
      0.014 * Math.sin(time * 0.34),
    )
    roots.material.uniforms.opacity.value = rootAlpha
    roots.material.uniforms.growth.value = smooth(0.24, 0.99, p)
    roots.material.uniforms.uTime.value = time
    roots.material.uniforms.dpr.value = dpr
  }
  const visible = arrival + gold
  gate.group.visible = visible > 0.001
  if (gate.group.visible) {
    const finish = p > lab
    const x = finish && !compact ? contact * w * 0.22 : 0
    const y = compact ? 1.88 : 0.7 * (1 - contact)
    gate.group.position.set(x * (1 - arrival), y * (1 - arrival), finish ? 0 : 4 * arrival)
    gate.group.scale.setScalar(
      (compact ? Math.min(0.59, w * 0.137) : 1) *
        (finish ? 0.82 : 0.94) *
        (0.5 + 0.5 * visible) *
        (1 - 0.66 * arrival),
    )
    gate.group.rotation.set(
      0.22 * Math.sin(time * 0.6),
      finish ? 0.4 * Math.sin(time * 0.32) : time * 0.46 + 3.8 * p + 2.1 * arrival,
      -0.31,
    )
    gate.globe.visible = finish
    gate.globe.rotation.z = 0.31 + 0.14 * Math.sin(time * 0.46)
    gate.rings.forEach((r, n) => {
      r.rotation.set(
        n === 2 && !finish ? time * 0.8 + n : 0.06 * n,
        n === 3 ? time * 0.62 : n * 0.14,
        time * 0.17,
      )
      r.visible = !finish || n !== 3
      if (finish && n === 2) r.rotation.set(0, 0, 0)
    })
    gate.mat.uniforms.opacity.value = visible
    gate.mat.uniforms.gold.value = gold
    gate.mat.uniforms.uTime.value = time
  }
  placeCards(p, w, compact, gallery, time, path, world)
  const chamber = smooth(last + 0.18, lab - 0.04, p) * (1 - smooth(lab + 0.1, finale - 0.16, p))
  room.chamber.visible = chamber > 0.001
  if (room.chamber.visible) {
    room.chamber.position.set(
      compact ? 0 : w * 0.218,
      compact ? 2.3 : -8 * smooth(0, 1, lab - p),
      3.6 * (p - lab),
    )
    room.chamber.scale.setScalar(compact ? 0.34 : Math.min(w * 0.046, 0.78))
    room.chamber.rotation.z = 0.075 * time + p * 1.4
    room.crystal.rotation.set(time * 0.57, time * 0.8, 0.14)
    room.core.rotation.set(-time * 0.6, -time * 0.34, 1)
    room.steel.uniforms.opacity.value = chamber * 0.51
    room.steel.uniforms.uTime.value = time
    room.glow.opacity = chamber * 0.37
    room.core.material.opacity = chamber * 0.7
  }
}
function Universe({ path, open, loaded, fail }: Props) {
  const textures = useTexture(maps)
  const gl = useThree((s) => s.gl)
  const software = useMemo(() => {
    const ctx = gl.getContext()
    const debug = ctx.getExtension('WEBGL_debug_renderer_info')
    const gpu = debug ? ctx.getParameter(debug.UNMASKED_RENDERER_WEBGL) : ''
    return /swiftshader|llvmpipe|software/i.test(gpu)
  }, [gl])
  const low = software || innerWidth < 760 || navigator.hardwareConcurrency <= 4
  const [eco, reduce] = useState(low)
  const world = useMemo(() => build(textures, low), [textures, low])
  const clock = useRef({ time: 0, frames: 0, slow: 0, started: 0 })
  const setDpr = useThree((s) => s.setDpr)
  useEffect(() => {
    setDpr(
      software
        ? Math.min(1, 1050 / innerWidth)
        : eco
          ? Math.min(1.14, devicePixelRatio)
          : Math.min(1.65, devicePixelRatio),
    )
  }, [eco, setDpr, software])
  useEffect(() => {
    const canvas = gl.domElement
    canvas.addEventListener('webglcontextlost', fail)
    return () => {
      canvas.removeEventListener('webglcontextlost', fail)
      world.dispose()
    }
  }, [fail, world, gl])
  useFrame(({ camera, size }, dt) => {
    const c = clock.current
    c.frames++
    if (c.frames === 2) {
      c.started = performance.now()
      loaded()
    }
    if (!eco && c.frames > 32) {
      c.slow = dt > 0.028 ? c.slow + 1 : Math.max(0, c.slow - 1)
      if (c.slow > 40) reduce(true)
    }
    const delta = Math.min(0.08, dt)
    if (!path.paused) c.time += delta
    path.boost = Math.max(0, path.boost - delta * 0.85)
    path.zoom = path.paused
      ? Number(path.selected >= 0)
      : T.MathUtils.damp(path.zoom, Number(path.selected >= 0), 8, delta)
    const p = path.p
    const arrival =
      path.paused || c.frames < 2
        ? 0
        : (1 - smooth(0, 1220, performance.now() - c.started)) * (1 - smooth(0, 0.18, p))
    const z =
      12 +
      arrival * 3 -
      (path.paused
        ? 0
        : 1.8 * Math.pow(Math.sin(Math.PI * smooth(0, 1, p)), 2) +
          0.65 * Math.sin(Math.PI * smooth(1, 2, p)) +
          0.62 * Math.sin(Math.PI * smooth(last, lab, p)))
    camera.position.x = T.MathUtils.damp(camera.position.x, path.paused ? 0 : path.mx * 0.36, 5, delta)
    camera.position.y = T.MathUtils.damp(camera.position.y, path.paused ? 0 : path.my * 0.27, 5, delta)
    camera.position.z = z
    camera.lookAt(0, 0, 0)
    animate(
      world,
      path,
      (10 * size.width) / size.height,
      c.time,
      gl.getPixelRatio(),
      eco,
      size.height,
      arrival,
    )
  })
  const pick = useCallback(
    (e: ThreeEvent<MouseEvent>) => {
      const i = e.object.userData.index
      if (
        i !== undefined &&
        e.object.visible &&
        path.p > first - 0.5 &&
        path.p < last + 0.5 &&
        e.delta < 9
      ) {
        e.stopPropagation()
        open(i)
      } else if (path.p < 0.55 && !path.paused) path.boost = 1
    },
    [path, open],
  )
  return (
    <>
      <primitive
        object={world.root}
        onClick={pick}
        onPointerMove={(e: ThreeEvent<PointerEvent>) => {
          path.hover = e.object.userData.index !== undefined && e.object.visible
          if (path.hover) e.stopPropagation()
        }}
        onPointerOut={() => {
          path.hover = false
        }}
      />
      {!eco && (
        <EffectComposer multisampling={0}>
          <Bloom mipmapBlur intensity={0.34} luminanceThreshold={0.92} radius={0.52} />
        </EffectComposer>
      )}
    </>
  )
}
export default function Stage(props: Props) {
  return (
    <div className="stage" aria-hidden="true">
      <Canvas
        gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
        camera={{ fov: 45.23973, position: [0, 0, 12], near: 0.1, far: 100 }}
        flat
        frameloop={props.obscured ? 'never' : 'always'}
        dpr={[1, 1.65]}
      >
        <Suspense fallback={null}>
          <Universe {...props} />
        </Suspense>
      </Canvas>
    </div>
  )
}
