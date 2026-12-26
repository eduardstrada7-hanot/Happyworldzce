import { bands, links, rings as radii } from './mark'
import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { glass } from './materials'

const tau = 2 * Math.PI
function tube(points: T.Vector3[], radius: number, sides = 8) {
  return new T.TubeGeometry(new T.CatmullRomCurve3(points), 96, radius, sides, false)
}

export function sculpture() {
  const mat = glass()
  const pieces: T.BufferGeometry[] = []
  // Three intertwined strands and a succession of flared, irregular glass
  // vertebrae make a continuous twisting column behind the orbit.
  for (let n = 0; n < 3; n++) {
    const curve = Array.from({ length: 101 }, (_, i) => {
      const a = (n * tau) / 3 + i * 0.21
      return new T.Vector3(Math.cos(a) * 0.51, (i - 50) * 0.36, Math.sin(a) * 0.51)
    })
    pieces.push(tube(curve, 0.46, 12))
  }
  for (let n = -17; n <= 17; n++) {
    const geo = new T.TorusGeometry(1.03, 0.4, 14, 48)
    const v = geo.attributes.position
    for (let j = 0; j < v.count; j++) {
      const x = v.getX(j),
        y = v.getY(j)
      const a = Math.atan2(y, x)
      const r = 1 + 0.5 * Math.pow(Math.abs(Math.sin(a * 1.5)), 5)
      v.setXYZ(j, x * r, y * r, v.getZ(j) * 0.95 + 0.32 * Math.cos(a * 3) - 0.31 * r)
    }
    geo.computeVertexNormals()
    geo
      .rotateX(Math.PI * 0.5)
      .rotateY(n * 0.51)
      .translate(0, n * 0.98, 0)
    pieces.push(geo)
  }
  const spine = new T.Mesh(mergeGeometries(pieces), mat)
  pieces.forEach((g) => g.dispose())
  return spine
}

export function portal() {
  const group = new T.Group(),
    mat = glass()
  const rings = [2.75, 2.46, 1.91, 1.14].map((r, i) => {
    const mesh = new T.Mesh(new T.TorusGeometry(r, [0.126, 0.044, 0.21, 0.105][i], 24, 128), mat)
    group.add(mesh)
    return mesh
  })
  const globe = new T.Group()
  // Cast the same logo as the two-dimensional mark, with metallic chords and inset jewels.
  const scale = 1.68 / 168
  const frame: T.BufferGeometry[] = radii.map((r) => new T.TorusGeometry(r * scale, 0.016, 6, 96))
  for (const { from, to } of links) {
    const dx = to.x - from.x,
      dy = to.y - from.y
    frame.push(
      new T.CylinderGeometry(0.014, 0.014, scale * Math.hypot(dx, dy), 6)
        .rotateZ(Math.atan2(dx, dy))
        .translate((scale * (from.x + to.x)) / 2, (-scale * (from.y + to.y)) / 2, 0),
    )
  }
  globe.add(new T.Mesh(mergeGeometries(frame), mat))
  frame.forEach((f) => f.dispose())
  const gems = new T.InstancedMesh(new T.SphereGeometry(1, 16, 12), new T.MeshBasicMaterial(), 30)
  bands.flat().forEach(({ x, y, color, radius }, i) => {
    const r = scale * radius
    gems.setMatrixAt(i, new T.Matrix4().makeScale(r, r, r).setPosition(scale * x, -scale * y, 0.04))
    gems.setColorAt(i, new T.Color(color).multiplyScalar(1.35))
  })
  globe.add(gems)
  group.add(globe)
  return { group, mat, rings, globe }
}

export function labSpace() {
  const arch: T.BufferGeometry[] = [],
    light: T.BufferGeometry[] = []
  const steel = glass()
  const glow = new T.MeshBasicMaterial({ color: '#a6eaff', transparent: true })
  for (let i = 0; i < 21; i++) {
    const z = 3 - i * 1.44
    const ring = new T.TorusGeometry(6.3, 0.16, 8, 8)
    ring.rotateZ(0.3927 + i * 0.046)
    ring.translate(0, 0, z)
    arch.push(ring)
    const strip = new T.TorusGeometry(6.09, 0.019, 6, 8)
    strip.rotateZ(0.3927 + i * 0.046)
    strip.translate(0, 0, z)
    light.push(strip)
  }
  for (let i = 0; i < 16; i++) {
    const a = (i * tau) / 16
    arch.push(new T.BoxGeometry(0.06, 0.09, 30).translate(6.2 * Math.cos(a), 6.2 * Math.sin(a), -13))
  }
  const chamber = new T.Group()
  const frame = new T.Mesh(mergeGeometries(arch), steel)
  const leds = new T.Mesh(mergeGeometries(light), glow)
  chamber.add(frame, leds)
  arch.concat(light).forEach((g) => g.dispose())
  const crystal = new T.Mesh(new T.OctahedronGeometry(1.38, 0), steel)
  const core = new T.Mesh(
    new T.IcosahedronGeometry(1.65, 1),
    new T.MeshBasicMaterial({ color: '#d0fbff', wireframe: true, transparent: true }),
  )
  chamber.add(crystal, core)
  return { chamber, crystal, core, steel, glow }
}

export function orbits() {
  const group = new T.Group()
  const lines = [0, 1, 2].map((i) => {
    const geometry = new T.TorusGeometry(0.47 + i * 0.046, 0.00086, 5, 200)
    const mesh = new T.Mesh(
      geometry,
      new T.MeshBasicMaterial({
        color: [0x8eefff, 0xb4befc, 0xb5a4ff][i],
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    )
    mesh.rotation.set(1.27 + i * 0.055, 0.12 + i * 0.03, -0.37 + i * 0.33, 'ZXY')
    mesh.renderOrder = i === 0 ? 4 : 0
    group.add(mesh)
    return mesh
  })
  const moons = lines.map((l, i) => {
    const moon = new T.Mesh(
      new T.SphereGeometry(i === 0 ? 0.006 : 0.004, 16, 10),
      new T.MeshBasicMaterial({ color: 0xcbf8ff, transparent: true }),
    )
    moon.renderOrder = 4
    l.add(moon)
    return moon
  })
  return { group, lines, moons }
}
