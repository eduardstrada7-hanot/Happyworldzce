import * as T from 'three'

// The environment is analytic so each rib can pick up long softbox reflections
// and chromatic dispersion without capturing the scene per object.
export function glass() {
  return new T.ShaderMaterial({
    transparent: true,
    side: T.DoubleSide,
    uniforms: { uTime: { value: 0 }, opacity: { value: 1 }, gold: { value: 0 } },
    vertexShader: `
   varying vec3 vN, vP;
   void main(){
    vec4 mv=modelViewMatrix*vec4(position,1.);
    vP=mv.xyz; vN=normalMatrix*normal;
    gl_Position=projectionMatrix*mv;
   }`,
    fragmentShader: `
   varying vec3 vN,vP;
   uniform float uTime,opacity,gold;
   vec3 studio(vec3 r){
     float a=atan(r.x,r.z)+.07*uTime;
     float k=r.y+.18*sin(a*3.4)+.13*cos(a*1.2);
     float thin=pow(abs(sin(9.*k+2.*sin(a))),34.);
     float strip=smoothstep(.78,.93,sin(a*4.+2.*k));
     float rim=pow(1.-abs(r.y),6.);
     float band=pow(max(0.,cos(k*8.+a*2.)),7.);
     vec3 cool=mix(vec3(.026,.47,1.),vec3(.84,.102,1.),.5+.5*sin(a*2.+k));
     vec3 light=mix(cool,vec3(1.,.54,.09),gold);
     return (1.5*band+.6*thin+.3*rim)*light+vec3(strip*(.22+1.4*rim)+.73*thin+.4*band);
   }
   void main(){
    vec3 n=normalize(vN)*(gl_FrontFacing?1.:-1.);
    vec3 i=normalize(vP);
    float f=pow(1.-abs(dot(n,i)),2.);
    vec3 R=reflect(i,n);
    vec3 refraction=vec3(studio(refract(i,n,.73)).r,studio(refract(i,n,.70)).g,studio(refract(i,n,.67)).b);
    vec3 col=vec3(.002,.009,.04)+studio(R)*(.22+f*.65)+refraction*.14+vec3(.48,.7,1.)*f;
    col=mix(col,col*vec3(1.35,.85,.46),gold);
    gl_FragColor=vec4(col,opacity*min(1.,.65+.65*f+.2*col.g));
    #include <colorspace_fragment>
   }`,
  })
}
export function cardMaterial(map: T.Texture, caption: T.Texture) {
  return new T.ShaderMaterial({
    uniforms: {
      map: { value: map },
      caption: { value: caption },
      time: { value: 0 },
      focus: { value: 0 },
      alpha: { value: 1 },
      ratio: { value: 1.7 },
      angle: { value: 0 },
    },
    transparent: true,
    side: T.DoubleSide,
    vertexShader: `
 varying vec2 vUv;
 void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `
 varying vec2 vUv;
 uniform sampler2D map,caption;
 uniform float time,focus,alpha,ratio,angle;
 void main(){
   vec2 size=vec2(ratio,1.);
   vec2 p=(vUv-.5)*size;
   vec2 q=abs(p)-size*.5+.061;
   float d=length(max(q,0.))+min(max(q.x,q.y),0.)-.061;
   if(d>.0)discard;
   float edge=exp(105.*d);
   vec2 uv=(vUv-.5)*vec2(min(1.,ratio/1.79),1.)*.944+.5;
   uv.x+=.012*sin(time*.6+angle)+.002*sin(time+uv.y*30.);
   uv.y+=.008*cos(time*.8+angle)+.003*cos(11.*uv.x+time);
   uv-=p*edge*.05;
   vec3 col=texture2D(map,uv).rgb;
   col.r=texture2D(map,uv+p*.024*edge).r;
   col*=.52+.26*focus;
   col*=1.-.5*exp(-p.y*p.y*32.);
   col+=vec3(.017,.032,.1)*(.25+1.-focus);
   float band=pow(max(0.,cos(3.*p.x+1.4*p.y+angle*1.9+time*.28)),13.);
   col+=vec3(.13,.19,.24)*band*(.13+.5*abs(sin(angle)));
   vec2 labelUV=(vUv-.5)*vec2(1.,1.77/ratio)+.5;
   vec4 label=texture2D(caption,labelUV);
   if(gl_FrontFacing)col=mix(col,label.rgb,label.a);
   float glint=.5+.5*sin(4.*p.x-6.*p.y+angle+time*.45);
   col+=vec3(.31,.65,1.)*edge*(.33+glint);
   col+=vec3(1.)*(1.-smoothstep(.0007,.0035,abs(d+.003)))*(.31+glint);
   gl_FragColor=vec4(col,alpha*(.90+edge*.10));
   #include <colorspace_fragment>
 }`,
  })
}

export function labelTexture(title: string) {
  const canvas = document.createElement('canvas')
  canvas.width = 1200
  canvas.height = 675
  const ctx = canvas.getContext('2d')!
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = 'white'
  ctx.shadowColor = 'rgba(0,5,22,.95)'
  ctx.shadowBlur = 34
  ctx.font = '600 82px "Unbounded Variable", sans-serif'
  const label = title.toUpperCase()
  ctx.fillText(label, 600, 342, 1050)
  ctx.shadowBlur = 14
  ctx.strokeStyle = 'white'
  ctx.lineWidth = 2.8
  ctx.beginPath()
  ctx.arc(1122, 598, 39, 0, Math.PI * 2)
  ctx.moveTo(1109, 611)
  ctx.lineTo(1135, 585)
  ctx.lineTo(1110, 585)
  ctx.moveTo(1135, 585)
  ctx.lineTo(1135, 610)
  ctx.stroke()
  const texture = new T.CanvasTexture(canvas)
  texture.colorSpace = T.SRGBColorSpace
  return texture
}
export function seeded(seed = 817) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
}
