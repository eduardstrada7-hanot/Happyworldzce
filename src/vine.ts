import * as T from 'three'
import { seeded } from './materials'

const turn = Math.PI * 2
const V = T.Vector3

// A single indexed surface for the trunk, rootlets, climbing stems and leaves.
// Only the construction curves live on the CPU. Animation never rebuilds the mesh.
export function makeVine(low: boolean) {
  const random = seeded(1034)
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
        const w = Math.pow(mid, 0.86) * (0.33 - 0.14 * t)
        const pos = center
          .clone()
          .addScaledVector(span, length * w * x)
          .addScaledVector(up, length * w * (0.35 * Math.abs(x) + 0.32 * (2 * t - 1) * x))
        point(pos, x, t, seed)
        if (i < rows && k < 4) quad(start + k, 5)
      }
    }
  }

  const trunk = (h: number) =>
    new V(
      0.56 * Math.sin(h * 0.94 + 0.52) + 0.18 * Math.cos(h * 1.66),
      h,
      0.46 * Math.sin(h * 0.87 - 0.5),
    )
  const sample = (n: number, fn: (t: number) => T.Vector3) =>
    Array.from({ length: n + 1 }, (_, i) => fn(i / n))
  const radial = (a: number) => new V(Math.cos(a), 0, Math.sin(a))
  wood(
    sample(60, (t) => trunk(-12 + t * 24)),
    0.86,
    0.48,
    136,
  )
  // Uneven buttresses disappear into the trunk and emerge as separate vines.
  for (let i = 0; i < 5; i++) {
    const a = (i * turn) / 5
    wood(
      sample(72, (t) => {
        const h = 24 * t - 12
        const angle = a + 0.71 * h + 0.29 * Math.sin(h * 0.98 + a)
        return trunk(h).addScaledVector(
          radial(angle),
          0.69 + 0.17 * Math.sin(h * 1.21 + a) + 0.08 * Math.cos(h * 2.35),
        )
      }),
      i === 2 ? 0.4 : 0.26,
      0.12,
      148,
    )
  }

  function leaves(curve: T.CatmullRomCurve3, dir: T.Vector3, count: number, scale: number) {
    const side = new V(-dir.z, 0, dir.x)
    for (let j = 0; j < count; j++) {
      const t = 0.28 + (0.69 * j) / count
      const sign = j % 2 === 0 ? -1 : 1
      const axis = dir.clone().multiplyScalar(0.39 + random() * 0.45)
      axis.y = sign * (0.53 + random() * 0.65)
      axis.addScaledVector(side, random() - 0.5)
      const across = dir.clone().multiplyScalar(-sign)
      across.y = 0.5
      across.addScaledVector(side, random() * 1.75 - 1.1)
      leaf(curve.getPointAt(t), axis, across, scale * (1.17 - 0.46 * t) * (0.87 + 0.3 * random()))
    }
    leaf(
      curve.getPointAt(1),
      curve.getTangentAt(1).add(new V(0, 0.2, 0)),
      new V(0, 1, 0.35),
      scale * 0.78,
    )
  }

  // Asymmetric forks above the cards and a wider fan of descending roots below.
  // The forks start inside their parent and taper continuously to hairline tips.
  for (const sign of [1, -1]) {
    const top = sign === 1
    const count = top ? 5 : 7
    for (let i = 0; i < count; i++) {
      const a = (i * turn) / count + (top ? 0.13 : -0.28) + 0.15 * random()
      const dir = radial(a),
        side = radial(a + Math.PI / 2)
      const h = (top ? 2.22 : 1.85) + random() * 0.86
      const origin = trunk(sign * h)
      const reach = (top ? 5.7 : 6.35) + 1.2 * random()
      const rise = top ? 3.05 + random() * 0.85 : 3.38 + random() * 1.15
      const phase = random() * turn
      function fork(t: number) {
        const p = origin
          .clone()
          .addScaledVector(dir, reach * (0.38 * t + 0.62 * t * t))
          .addScaledVector(side, 0.58 * Math.sin(7 * t + phase) * Math.sin(t * Math.PI))
        p.y +=
          sign *
          (rise * (1 - Math.pow(1 - t, 2.15)) +
            (top ? 0.39 : 0.58) * t * Math.sin(11 * t + phase) +
            0.19 * Math.sin(18 * t + phase) * Math.sin(t * Math.PI) +
            (top ? 0.37 : 1.48) * Math.pow(t, 5))
        return p
      }
      const limb = wood(sample(16, fork), top ? 0.45 : 0.53, 0.018, 62, 1.3)
      for (let j = 0; j < 3; j++) {
        const t = 0.31 + 0.21 * j + 0.07 * random()
        const branch = limb.getPointAt(t)
        const along = limb.getTangentAt(t)
        const outward = radial(a + (j % 2 ? -0.81 : 0.76))
        const bend = (j === 0 ? 1.97 : j === 1 ? -0.69 : 1.27) * sign
        const twig = wood(
          sample(12, (s) => {
            const p = branch
              .clone()
              .addScaledVector(along, 0.78 * s)
              .addScaledVector(outward, (1.4 + 0.45 * j) * s)
            p.y += bend * s + 0.35 * Math.sin(8 * s + phase) * s + (top ? 0 : -1.23) * s * s * s
            p.addScaledVector(side, 0.21 * Math.sin(s * 10 + phase) * s)
            return p
          }),
          0.21 * (1 - t),
          0.013,
          26,
          1.35,
        )
        if (top) leaves(twig, outward, j === 2 ? 3 : 4, j === 0 ? 0.72 : 0.88)
      }
      if (top) leaves(limb, dir, 6, 1.06)
      // Fine climbing tendril curling back towards the shoot.
      const base = limb.getPointAt(0.48)
      const bend = top ? 1 : -1
      const spiral = wood(
        sample(34, (t) => {
          const a = t * 7.6,
            radius = 0.7 * (1 - t) + 0.09
          const p = base.clone().addScaledVector(dir, 1.45 * t + 0.79 - radius * Math.cos(a))
          p.y += bend * (1.15 * t + radius * Math.sin(a))
          return p.addScaledVector(side, 0.5 * t)
        }),
        0.059,
        0.006,
        46,
      )
      if (top) leaf(spiral.getPointAt(0.21), dir.clone().add(new V(0, 0.66, 0)), new V(0, 1, 0.3), 0.75)
    }
  }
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
  const vine = new T.Mesh(geometry, sapGlass())
  vine.name = 'Giving tree · roots and climbing vines'
  return vine
}

function sapGlass() {
  return new T.ShaderMaterial({
    transparent: true,
    side: T.DoubleSide,
    forceSinglePass: true,
    uniforms: { uTime: { value: 0 }, opacity: { value: 1 }, accent: { value: new T.Color('#23caff') } },
    vertexShader: `
    attribute float part;
    varying vec3 vN, vP, vData;
    uniform float uTime;
    void main(){
      vec3 p=position;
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
    uniform float uTime,opacity;
    uniform vec3 accent;
    varying vec3 vN, vP, vData;
    void main(){
      vec3 n=normalize(vN)*(gl_FrontFacing?1.:-1.);
      vec3 eye=normalize(vP);
      float rim=pow(1.-min(1.,abs(dot(eye,n))),2.6);
      vec3 R=reflect(eye,n);
      float u=vData.x, v=vData.y;
      float side=smoothstep(-4.8,4.8,vP.x+.9*sin(vP.y));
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
        vec3 jade=mix(vec3(.008,.76,.46),vec3(.014,.55,1.),phase);
        vec3 blade=mix(jade,tint,side*.64);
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
      gl_FragColor=vec4(col,opacity*(.88+.12*rim));
      #include <colorspace_fragment>
    }`,
  })
}
