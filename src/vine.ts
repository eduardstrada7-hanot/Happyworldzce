import * as T from 'three'
import { seeded } from './materials'

// Leave room for the scroll hint below the longest rootlets.
export const desktopRootHeight = 0.92

const turn = Math.PI * 2
const V = T.Vector3

// A single indexed surface for the trunk, rootlets, climbing stems and leaves.
// Only the construction curves live on the CPU. Animation never rebuilds the mesh.
function plant(low: boolean, seed: number) {
  const random = seeded(seed)
  const vertices: number[] = [],
    uv: number[] = [],
    parts: number[] = [],
    indices: number[] = []
  const seams: [number, number][] = []
  const point = (p: T.Vector3, u: number, v: number, part: number) => {
    vertices.push(p.x, p.y, p.z)
    uv.push(u, v)
    parts.push(part)
  }
  function quad(i: number, stride: number) {
    indices.push(i, i + 1, i + stride, i + 1, i + stride + 1, i + stride)
  }
  // Transport a fluted cross section along the curve. Each flute twists at
  // a slightly different rate, like the grain of a root growing around a rock.
  function wood(path: T.Vector3[], r: number, tip: number, steps: number, weight = 1) {
    const curve = new T.CatmullRomCurve3(path)
    const length = curve.getLength()
    const count = low ? Math.max(10, Math.round(steps * 0.74)) : steps
    const sides = r > 0.39 ? (low ? 16 : 24) : r > 0.14 ? (low ? 10 : 14) : low ? 5 : 7
    const frames = curve.computeFrenetFrames(count, false)
    const centers = curve.getSpacedPoints(count)
    const seed = random() * turn
    const q = new V()
    for (let j = 0; j <= count; j++) {
      const t = j / count,
        d = length * t
      const phase = seed + d * 0.64 + 0.38 * Math.sin(d * 1.6 + seed)
      const width =
        (tip + (r - tip) * Math.pow(1 - t, weight)) *
        (1 + 0.07 * Math.sin(d * 2.4 + seed) + 0.035 * Math.sin(d * 4.1))
      const start = parts.length
      seams.push([start, start + sides])
      for (let k = 0; k <= sides; k++) {
        const a = (k / sides) * turn
        const rad =
          width *
          (1 +
            0.12 * Math.sin(4 * a + phase) +
            0.065 * Math.sin(7 * a - 1.2 * phase) +
            0.073 * Math.cos(2 * a + phase * 0.6))
        q.copy(centers[j])
          .addScaledVector(frames.normals[j], Math.cos(a) * rad)
          .addScaledVector(frames.binormals[j], Math.sin(a) * rad)
        point(q, k / sides, d + seed, -r)
        if (k < sides && j < count) quad(start + k, sides + 1)
      }
    }
    return curve
  }

  // Fold each blade about its midrib and curl its pointed end. Positive part
  // values distinguish foliage in the shader and carry each leaf's wind phase.
  function leaf(base: T.Vector3, axis: T.Vector3, across: T.Vector3, length: number) {
    axis.normalize()
    const span = across.addScaledVector(axis, -axis.dot(across)).normalize()
    const up = new V().crossVectors(span, axis)
    const seed = 0.1 + random() * 6
    const rows = low ? 8 : 12
    const curl = (random() - 0.5) * 0.44
    for (let i = 0; i <= rows; i++) {
      const t = i / rows,
        mid = Math.max(0.001, Math.sin(Math.PI * t))
      const center = base
        .clone()
        .addScaledVector(axis, t * length)
        .addScaledVector(span, curl * t * t * length)
        .addScaledVector(up, (mid * 0.16 - 0.19 * t * t) * length)
      const start = parts.length
      for (let k = 0; k <= 4; k++) {
        const x = (k - 2) * 0.5
        const w = Math.pow(mid, 0.67) * (0.44 - 0.25 * t)
        const pos = center
          .clone()
          .addScaledVector(axis, -length * w * x * x * (1 - t) * 0.43)
          .addScaledVector(span, length * w * x)
          .addScaledVector(up, length * w * (0.35 * Math.abs(x) + 0.32 * (2 * t - 1) * x))
        point(pos, x, t, seed)
        if (i < rows && k < 4) quad(start + k, 5)
      }
    }
  }

  function finish(name: string, root: boolean) {
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
    geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    geometry.setAttribute('part', new T.Float32BufferAttribute(parts, 1))
    geometry.setIndex(indices)
    geometry.computeVertexNormals()
    const normals = geometry.getAttribute('normal')
    const n = new V()
    for (const [a, b] of seams) {
      n.fromBufferAttribute(normals, a).add(new V().fromBufferAttribute(normals, b)).normalize()
      normals.setXYZ(a, n.x, n.y, n.z)
      normals.setXYZ(b, n.x, n.y, n.z)
    }
    const vine = new T.Mesh(geometry, sapGlass(root))
    vine.name = name
    return vine
  }
  return { wood, leaf, finish, random }
}

const sample = (n: number, fn: (t: number) => T.Vector3) =>
  Array.from({ length: n + 1 }, (_, i) => fn(i / n))
const radial = (a: number) => new V(Math.cos(a), 0, Math.sin(a))
type Stem = T.CatmullRomCurve3

// The tree's trunk narrows into a taproot. Lateral roots follow the descending
// tangent of the parent before splitting into progressively finer filaments.
export function makeRoots(low: boolean) {
  const { wood, finish, random } = plant(low, 128)
  const trunk = wood(
    [
      new V(-0.32, 6.6, -0.26),
      new V(-0.42, 4.8, -0.09),
      new V(0.26, 3.22, 0.06),
      new V(0.09, 2.48, 0.15),
      new V(-0.34, 1.54, 0.14),
      new V(-0.16, 0.78, 0.06),
      new V(0.26, 0.1, -0.04),
      new V(0.18, -0.62, -0.12),
      new V(-0.32, -1.27, 0.1),
      new V(-0.33, -2.07, 0.21),
      new V(0.09, -2.87, 0.23),
      new V(0.13, -3.44, 0.11),
      new V(-0.16, -4.15, 0.22),
    ],
    0.88,
    0.007,
    100,
    1.32,
  )
  // Exposed buttresses wrap around the root collar and flow into the forks.
  for (let k = 0; k < 6; k++) {
    const a = (k * turn) / 6
    wood(
      sample(44, (t) => {
        const u = t * (0.58 + 0.17 * Math.sin(3.2 * a))
        const twist = a + 6.4 * u + 1.01 * Math.sin(8.5 * u)
        const radius =
          0.79 * Math.pow(1 - u, 1.3) * (0.92 + 0.21 * Math.sin(17 * u + a)) * (1 - Math.pow(t, 5))
        return trunk.getPointAt(u).addScaledVector(radial(twist), radius)
      }),
      0.21 + 0.05 * Math.sin(2.3 * k),
      0.012,
      68,
    )
  }
  function divide(
    stem: Stem,
    start: number,
    azimuth: number,
    reach: number,
    drop: number,
    width: number,
    level: number,
  ) {
    const base = stem.getPointAt(start)
    const tangent = stem.getTangentAt(start)
    const phase = turn * random()
    const dir = radial(azimuth)
    const lateral = radial(azimuth + Math.PI / 2)
    const length = Math.hypot(reach, drop)
    const root = wood(
      sample(level === 2 ? 23 : 12, (t) => {
        const wave = Math.sin(t * 9 + phase) * 0.064 + Math.sin(t * 21 + phase) * 0.017
        const bow = Math.sin(Math.PI * t)
        const flare = t * t * (3 - 2 * t)
        const p = base
          .clone()
          .addScaledVector(tangent, 0.095 * length * bow)
          .addScaledVector(dir, reach * (0.65 * flare + 0.35 * t) + length * wave * bow)
          .addScaledVector(lateral, length * 0.09 * Math.sin(8 * t + phase) * t)
        p.y -= drop * (0.64 * t + 0.36 * t * t) + length * wave * bow * 0.6
        return p
      }),
      width,
      0.004,
      level === 2 ? 57 : level === 1 ? 27 : 13,
      1.48,
    )
    if (!level) return
    const n = level === 2 ? 5 : 2
    for (let k = 0; k < n; k++) {
      const t = 0.18 + (0.63 * (k + random() * 0.75)) / n
      const angle = azimuth + (k % 2 ? 1 : -1) * (0.52 + 1.44 * random())
      const size = length * (0.22 + 0.16 * random()) * (1.13 - 0.55 * t)
      divide(
        root,
        t,
        angle,
        size * (0.47 + 0.44 * random()),
        size * (0.71 + 0.49 * random()),
        width * (1 - t) * 0.44,
        level - 1,
      )
    }
  }
  for (let i = 0; i < 9; i++) {
    const a = (i * turn) / 9 + 0.16 * random()
    const spread = 2.48 + 0.83 * random()
    const start = 0.39 + 0.115 * random()
    divide(trunk, start, a, spread, 3.6 + 1.1 * random(), 0.23 + 0.11 * random(), 2)
  }
  for (let i = 0; i < 7; i++) {
    divide(trunk, 0.59 + 0.04 * i, 2.4 * i, 1.27 - 0.13 * i, 1.63 - 0.12 * i, 0.098 - 0.011 * i, 1)
  }
  const roots = finish('Giving tree · taproot', true)
  // Let a few of the canopy lights drift down the exposed rootlets. Sampling
  // the surface keeps them attached as the root turns, scales and grows.
  const surface = roots.geometry.getAttribute('position')
  const motes = new T.BufferGeometry()
  const positions = []
  for (let i = 0; i < (low ? 680 : 1560); i++) {
    const k = Math.floor(random() * surface.count)
    const gap = 0.06 + 0.7 * random() ** 2
    positions.push(
      surface.getX(k) + (random() - 0.5) * gap,
      surface.getY(k) + (random() - 0.5) * gap,
      surface.getZ(k) + gap * random(),
    )
  }
  motes.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  roots.material.uniforms.dpr = { value: 1 }
  const lights = new T.Points(
    motes,
    new T.ShaderMaterial({
      uniforms: roots.material.uniforms,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `
      uniform float uTime, growth, opacity, dpr;
      varying vec4 glow;
      void main(){
        float seed = float(gl_VertexID) * 2.39996;
        float pulse = pow(.5 + .5 * cos(seed + uTime * 1.63), 4.);
        vec3 p = position + .11 * vec3(sin(seed+uTime), cos(seed+.78*uTime), 0.);
        float reach = smoothstep(0., .54, p.y - mix(5.5, -5.7, growth));
        vec3 color = mix(vec3(.28,.76,1.), vec3(1.,.71,.23), step(.73, sin(seed)));
        glow = vec4(color, reach * opacity * (.19 + pulse * .81));
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p,1.);
        gl_PointSize = (2. + pulse * 5.) * dpr;
      }`,
      fragmentShader: `
      varying vec4 glow;
      void main(){
        vec2 p = gl_PointCoord - .5;
        float d = dot(p,p);
        gl_FragColor = vec4(glow.rgb,glow.a * (exp(-56.*d) + .3*exp(-15.*d)));
      }`,
    }),
  )
  lights.renderOrder = 1
  roots.add(lights)
  return roots
}

// A climbing vine has no root fan. Thin runners follow the rising stem and
// send out alternating leaves and tightly rolled growing tips at each node.
export function makeVine(low: boolean) {
  const { wood, leaf, finish, random } = plant(low, 1034)
  const center = (h: number) =>
    new V(0.81 * Math.sin(0.94 * h + 0.37) + 0.27 * Math.sin(1.68 * h), h, 0.51 * Math.cos(0.95 * h))
  const stem = wood(
    sample(76, (t) => center(-12 + 24 * t)),
    0.44,
    0.25,
    168,
  )
  for (let k = 0; k < 3; k++) {
    const a = (k * turn) / 3
    wood(
      sample(84, (t) => {
        const h = -12 + t * 24
        return center(h).addScaledVector(
          radial(a + h * 1.48 + 0.42 * Math.cos(h * 1.2 + a)),
          0.44 + 0.16 * Math.sin(h * 1.45 + a),
        )
      }),
      k === 1 ? 0.235 : 0.132,
      0.077,
      172,
    )
  }
  function shoot(curve: Stem, dir: T.Vector3, n: number, scale: number) {
    const cross = new V(-dir.z, 0, dir.x)
    for (let i = 0; i < n; i++) {
      const t = 0.14 + (0.79 * (i + random() * 0.4)) / n
      const sign = i % 2 === 0 ? -1 : 1
      const axis = dir.clone().multiplyScalar(0.52 + 0.42 * random())
      axis.y = sign * (0.55 + 0.39 * random())
      axis.addScaledVector(cross, random() - 0.5)
      const across = dir.clone().multiplyScalar(-sign)
      across.y = 0.52
      across.addScaledVector(cross, random() * 1.42 - 0.64)
      leaf(curve.getPointAt(t), axis, across, scale * (1.27 - 0.47 * t) * (0.83 + 0.35 * random()))
    }
  }
  function curl(base: T.Vector3, dir: T.Vector3, sign: number, size: number) {
    const side = new V(-dir.z, 0, dir.x)
    wood(
      sample(46, (t) => {
        const a = t * 10.8
        const r = size * (1 - 0.95 * t)
        const p = base.clone().addScaledVector(dir, size * (1 + 1.45 * t) - r * Math.cos(a))
        p.y += sign * (1.23 * size * t + r * Math.sin(a))
        return p.addScaledVector(side, 0.42 * t)
      }),
      0.069,
      0.007,
      53,
    )
  }
  // The lowest and highest shoots frame the card, even when viewed edge-on.
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const a = (i * turn) / 4 + 0.18 + (sign < 0 ? -0.47 : 0)
      const dir = radial(a),
        side = radial(a + Math.PI / 2)
      const h = sign * (3.1 + 0.48 * random())
      const base = center(h)
      const length = 4.38 + 1.18 * random()
      const phase = random() * turn
      const runner = wood(
        sample(28, (t) => {
          const p = base
            .clone()
            .addScaledVector(dir, length * (0.52 * t + 0.48 * t * t))
            .addScaledVector(side, 0.77 * Math.sin(t * 7.4) * Math.sin(phase + t * 3))
          p.y +=
            sign *
            (2.7 * (1 - Math.pow(1 - t, 3)) +
              0.58 * Math.sin(t * 9.2) * t +
              0.22 * Math.sin(phase + t * 7) * t)
          return p
        }),
        0.223,
        0.016,
        59,
        1.32,
      )
      shoot(runner, dir, 7, 1.13)
      curl(runner.getPointAt(0.68), dir, sign, 0.59)
      const branch = radial(a + 0.69)
      const fork = wood(
        sample(14, (t) => {
          const p = runner.getPointAt(0.42).addScaledVector(branch, 2.42 * t)
          p.y += sign * (1.78 * t + 0.33 * Math.sin(t * turn))
          return p
        }),
        0.097,
        0.014,
        32,
      )
      shoot(fork, branch, 3, 0.79)
    }
  }
  for (let i = 0; i < 16; i++) {
    const t = (4.4 + i * 1.01) / 24
    const dir = radial(i * 2.4)
    const axis = dir.clone()
    axis.y = 0.52 * Math.sin(4 * i) + 0.34
    leaf(stem.getPointAt(t), axis, new V(0.45, 1, 0.37), 1.26 + 0.57 * random())
    if (i % 2 === 0) curl(stem.getPointAt(t), dir, 1, 0.83)
  }
  return finish('Giving tree · climbing vine', false)
}

function sapGlass(root: boolean) {
  return new T.ShaderMaterial({
    transparent: true,
    side: T.DoubleSide,
    forceSinglePass: true,
    defines: root ? { TAPROOT: 1 } : {},
    uniforms: {
      uTime: { value: 0 },
      opacity: { value: 1 },
      growth: { value: 1 },
      accent: { value: new T.Color('#23caff') },
    },
    vertexShader: `
    attribute float part;
    varying vec3 vN, vP, vData;
    varying float vHeight;
    uniform float uTime;
    void main(){
      vec3 p=position;
      vHeight=p.y;
      if(part>0.){
        float rustle=sin(uTime*1.35+part+p.x*.8);
        p.z+=.12*uv.y*uv.y*rustle;
        p.y+=.063*uv.y*rustle;
      }
      vData=vec3(uv,part);
      vec4 mv=modelViewMatrix*vec4(p,1.);
      vP=mv.xyz;
      vN=normalMatrix*normal;
      gl_Position=projectionMatrix*mv;
    }`,
    fragmentShader: `
    uniform float uTime,opacity,growth;
    uniform vec3 accent;
    varying vec3 vN, vP, vData;
    varying float vHeight;
    void main(){
      vec3 n=normalize(vN)*(gl_FrontFacing?1.:-1.);
      vec3 eye=normalize(vP);
      float rim=pow(1.-min(1.,abs(dot(eye,n))),2.6);
      vec3 R=reflect(eye,n);
      float u=vData.x, v=vData.y;
      float side=smoothstep(-3.,3.,vP.x+.7*sin(vP.y));
      vec3 cool=mix(vec3(.018,.68,1.),vec3(.55,.12,1.),side);
      vec3 tint=mix(cool,accent,.22);
      vec3 pearl=vec3(.75,.91,1.);
      float light=.5+.5*dot(n,vec3(-.49,.68,.54));
      vec3 col;
      if(vData.z>0.){
        float phase=.5+.5*cos(vData.z*3.1);
        float mid=1.-smoothstep(0.,.054,abs(u));
        float edge=smoothstep(.86,1.,abs(u));
        float vein=pow(.5+.5*cos(42.*v-6.*abs(u)),9.);
        vec3 jade=mix(vec3(.012,.83,.42),vec3(.012,.48,.96),phase);
        vec3 blade=mix(jade,tint,side*.46);
        col=blade*(.13+.67*light*light+.17*v+.12*vein);
        col+=vec3(.4,1.,.78)*(.38*mid+.32*edge+.26*rim);
        col+=pearl*.53*pow(abs(R.y+.075*R.x),16.);
      }else{
        // Long, curving softbox highlights and internal streaks of luminous sap.
        float a=u*6.283185;
        float whorl=a+v*.095+.093*sin(v*1.5+a*2.);
        float grain=.5+.5*sin(whorl*15.+2.*sin(a*4.+v*.56));
        float streak=sin(whorl*5.+sin(a*3.+v*.4));
        float band=R.x*.66+R.z*.32+R.y*.55+.045*sin(whorl*12.);
        float white=exp(-75.*abs(band-.39))+.62*exp(-112.*abs(band+.48));
        float sky=pow(max(0.,1.-abs(band-.25)),6.);
        float shade=smoothstep(-.78,.45,R.x-.41*R.y+.23*sin(whorl*7.));
        float beam=pow(.5+.5*sin(whorl*3.+.53*sin(v*2.)),68.);
        float pulse=pow(.5+.5*cos(v*1.85-uTime*1.5+streak*.38),5.);
        col=vec3(.004,.007,.026)+tint*(.017+.13*light*light+.065*grain+.085*streak*streak+sky*.39)*(.28+.86*shade);
        col+=pearl*(1.16*white+.67*rim+.10*sky+.088*pow(grain,6.)*(.14+shade));
        col+=mix(tint,vec3(.38,1.,.86),.24)*beam*(.18+1.94*pulse);
        col+=tint*.23*(1.-smoothstep(.04,.22,-vData.z));
      }
      float alpha=opacity*(.88+.12*rim);
      #ifdef TAPROOT
        float tip=vHeight-mix(5.5,-5.7,growth);
        if(tip<0.)discard;
        alpha*=smoothstep(.0,.45,tip);
        col+=vec3(.33,.8,1.)*exp(-6.*tip);
      #endif
      gl_FragColor=vec4(col,alpha);
      #include <colorspace_fragment>
    }`,
  })
}
