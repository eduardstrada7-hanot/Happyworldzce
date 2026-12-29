import * as T from 'three'
import { seeded } from './materials'

// Each vertex carries stable random coordinates. The GPU moves it between
// the star field, streams below the tree, a rotating helix and a gold shell.
export function makeParticles(low: boolean) {
  const count = low ? 19200 : 52600
  const seed = seeded()
  const attr = new Float32Array(count * 3)
  for (let i = 0; i < attr.length; i++) attr[i] = seed()
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.BufferAttribute(attr, 3))
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: {
      time: { value: 0 },
      p: { value: 0 },
      width: { value: 16 },
      dpr: { value: 1 },
      gallery: { value: 0 },
      gold: { value: 0 },
      burst: { value: 0 },
      accent: { value: new T.Color() },
      compact: { value: 0 },
      contact: { value: 0 },
      boost: { value: 0 },
      arrival: { value: 0 },
    },
    vertexShader: `
   varying vec3 vColor;
   varying float vFade;
   uniform float time,p,width,dpr,gallery,gold,burst,compact,contact,boost,arrival;
   uniform vec3 accent;
   float hash(float k){return fract(sin(k*887.2)*47453.3);}
   void main(){
    vec3 s=position;
    float t=time*.17, k=hash(s.y), f=hash(s.x), g=hash(s.z);
    float tau=6.283185;
    float a=s.x*tau+t*.2;
    float glow=.56+.44*sin(t*9.+a*4.+f*40.);
    vec3 color=mix(vec3(.045,.46,1.),vec3(.69,.16,1.),s.y);
    float size=1.7+2.4*g;
    vec3 pos;
    float fade=.4;
    if(s.z<.115){
      float z=mod(s.x*22.+p*4.+t*.32,22.)-13.;
      pos=vec3((s.y-.5)*width*1.85+sin(t*.2+g)*.36,(k-.5)*18.,z);
      color=mix(vec3(.25,.46,1.),vec3(.94,.97,1.),g);
      size=1.25+f*f*f*3.25;
      fade=(.2+.78*glow)*(.15+.65*f)*smoothstep(0.,.12,s.z);
    }else{
      float u=fract(s.x+.012*t);
      float w=(k-.5)*(.15+2.3*f*f);
      float wave=sin(u*6.5+1.4+t*.23);
      float layer=step(.6,s.z);
      pos=vec3((u-.5)*width*1.45,-2.55+1.26*wave+w-.42*layer+sin(12.*u+t*.26+layer)*.38,-1.3+2.5*cos(7.*u+t*.1)+s.y);
      pos.y+=compact*2.6;
      color=mix(vec3(.02,.38,1.),vec3(.66,.045,1.),smoothstep(.47,.86,u));
      fade=(.13+.77*glow)*(.045+smoothstep(.27,.72,u))*(1.-smoothstep(.2,.94,p));
      size=1.05+3.2*g;
      float reveal=max(arrival,smoothstep(.03,.91,p));
      vec3 cloud=vec3(cos(a)*(1.+4.*s.y),sin(a)*(1.+4.*s.y),s.z*8.-3.);
      pos=mix(pos,cloud+vec3(0.,0.,9.*reveal),reveal);
      if(p>1.)pos=cloud+vec3(0.,0.,9.);
      fade+=sin(reveal*3.14159)*.65+.5*arrival;
      float b=a*1.45+.71*p+3.14*layer;
      float radius=4.05+sin(3.*b+t)*1.1+(s.y-.5)*(.72+2.7*f);
      vec3 spiral=vec3(radius*cos(b), (s.x-.5)*13.+w+sin(b+t)*1.48,radius*.66*sin(b)-3.2);
      pos=mix(pos,spiral,smoothstep(.81,1.85,p));
      color=mix(color,mix(accent,vec3(.52,.12,1.),.35*layer+.35*g),gallery);
      size*=1.+gallery*.84;fade+=gallery*(.21+1.04*glow)*mix(.18,.78,smoothstep(.9,4.9,abs(spiral.x)));
      if(gold>0.){
       float theta=s.x*tau+t*.43+2.*burst;
       float r=(2.38+(s.y-.5)*.52+.33*sin(6.*theta+t*1.9))*(1.+burst*2.7*f);
       r+=g*g*g*2.;
       vec3 orb=vec3(cos(theta)*r, sin(theta)*r,4.*(s.z-.6)+sin(3.*theta+t))*mix(1.,.62,compact);
       orb.xy+=vec2(.22*width*contact*(1.-compact),mix(.7*(1.-contact),1.88,compact));
       pos=mix(pos,orb,gold);
       color=mix(vec3(1.,.32,.015),vec3(1.,.9,.3),f);
       fade+=gold*(.05+.83*glow);size*=1.28;
      }
      pos.y+=boost*(s.z-.48)*3.;
    }
    color=mix(color,vec3(1.,.69,.17),gold*.52);
    vec4 mv=modelViewMatrix*vec4(pos,1.);
    gl_Position=projectionMatrix*mv;
    gl_PointSize=clamp(size*dpr*13./max(.8,-mv.z),1.,14.);
    vFade=fade*smoothstep(.2,3.,-mv.z);
    vColor=color;
   }`,
    fragmentShader: `
   varying vec3 vColor;
   varying float vFade;
   void main(){
    float d=length(gl_PointCoord-.5)*2.;
    float a=(exp(-d*d*4.)+.58*exp(-d*d*31.))*vFade;
    gl_FragColor=vec4(vColor,a);
    #include <colorspace_fragment>
   }`,
  })
  const points = new T.Points(geo, mat)
  points.frustumCulled = false
  points.renderOrder = 2
  return points
}

// Project the artist's texture onto a curved relief. Sample the canopy
// to seed a second, independently moving layer of luminous leaves.
export function makeTree(map: T.Texture, low: boolean) {
  const tree = new T.Group()
  const mesh = new T.PlaneGeometry(1, 1, 80, 80)
  const pos = mesh.attributes.position
  const relief = (x: number, y: number) =>
    0.16 - 0.64 * x * x - 0.21 * y * y + 0.021 * Math.sin(21 * x + 13 * y)
  for (let i = 0; i < pos.count; i++) pos.setZ(i, relief(pos.getX(i), pos.getY(i)))
  const bark = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { map: { value: map }, alpha: { value: 1 }, time: { value: 0 }, boost: { value: 0 } },
    vertexShader: `
  varying vec2 vUv;
  uniform float time,boost;
  void main(){
    vUv=uv;
    vec3 v=position;
    v.x+=smoothstep(.5,.95,uv.y)*(.002+boost*.014)*sin(time+uv.x*10.);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(v,1.);
  }`,
    fragmentShader: `
  uniform sampler2D map;uniform float alpha,time,boost;
  varying vec2 vUv;
  void main(){
    vec3 c=texture2D(map,vUv).rgb;
    float value=max(c.b,max(c.g,c.r));
    float a=smoothstep(.001,.056,value)*alpha;
    c+=vec3(.004,.01,.035)*(1.-smoothstep(.01,.16,value));c*=1.08+.13*sin(time*1.4-vUv.y*14.)+.12*sin(time*1.9+vUv.x*17.)+boost;
    gl_FragColor=vec4(c,a);
    #include <colorspace_fragment>
  }`,
  })
  const trunk = new T.Mesh(mesh, bark)
  trunk.renderOrder = 1
  tree.add(trunk)
  const sample = document.createElement('canvas')
  sample.width = sample.height = 480
  const ctx = sample.getContext('2d')!
  ctx.drawImage(map.image as HTMLImageElement, 0, 0, 480, 480)
  const pixels = ctx.getImageData(0, 0, 480, 480).data
  const rand = seeded()
  const vertices: number[] = [],
    colors: number[] = []
  for (let i = 0; i < (low ? 13600 : 43000); i++) {
    const x = rand(),
      y = rand() * 0.72
    const base = 4 * (Math.floor(x * 480) + 480 * Math.floor(y * 480))
    if (pixels[base + 2] < 125) continue
    const scatter = Math.pow(rand(), 3) * 0.19
    vertices.push(
      x - 0.5 + (rand() - 0.5) * scatter,
      0.5 - y + (rand() - 0.5) * scatter,
      relief(x - 0.5, 0.5 - y) + rand() * 0.14 - 0.033,
    )
    colors.push(pixels[base] / 255, pixels[base + 1] / 255, pixels[base + 2] / 255)
  }
  const leaves = new T.BufferGeometry()
  leaves.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  leaves.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  const firefly = new T.ShaderMaterial({
    vertexColors: true,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    uniforms: { time: { value: 0 }, dpr: { value: 1 }, unfold: { value: 0 }, boost: { value: 0 } },
    vertexShader: `
  uniform float time,dpr,unfold,boost;
  varying vec3 vColor;varying float intensity;
  void main(){
    float seed=fract(sin(position.z*451.)*4654.);
    float t=time*(.5+seed)+seed*51.;
    vec3 v=position;
    v+=vec3(cos(t),sin(t),sin(.4*t))*(.004+.035*seed*seed+boost*.14+unfold*.5);
    v.z+=unfold*seed;
    intensity=(.23+.74*pow(.5+.5*sin(2.*t),4.))*(1.-unfold);
    vColor=color;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(v,1.);
    gl_PointSize=dpr*(1.4+3.7*seed+boost*4.);
  }`,
    fragmentShader: `
  varying vec3 vColor;varying float intensity;
  void main(){gl_FragColor=vec4(vColor,exp(-19.*pow(length(gl_PointCoord-.5),2.))*intensity);}
  `,
  })
  const sparks = new T.Points(leaves, firefly)
  sparks.renderOrder = 3
  tree.add(sparks)
  return { tree, bark, firefly }
}
