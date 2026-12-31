// Draws the sea, sky, ships and planes as plain shapes at true size.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ISLANDS, SCRUB, PAVED, BUILDINGS, REEF, LAGOON } from './midway.js';
import { ships, usShips, places, planes, pose, find, sunHeight, SUN_BEARING, TYPES, SBD, spot } from './sim.js';
import { LAND } from './land.js';
import { WEATHER, TILE, cloudNoise, moonAt } from './weather.js';
import { LAUNCHES, LAUNCH_SPAN, at } from './data.js';

export const scene = new THREE.Scene();
const lerp = THREE.MathUtils.lerp, clamp = THREE.MathUtils.clamp, C = h => new THREE.Color(h);
const sunDir = new THREE.Vector3();

// Colours by sun height. The night end is brighter than the real thing, so ships can be seen.
const LOOK = [
  { h: -12, zenith: C('#0c1a30'), away: C('#1b2d48'), glow: C('#2a3d5a'), sea: C('#0d2036'), light: .55, sun: .25, tint: C('#8fa9cf') },
  { h: -6.3, zenith: C('#1c375c'), away: C('#3d5674'), glow: C('#86666c'), sea: C('#16354f'), light: 1.0, sun: .8, tint: C('#dcb39d') },
  { h: -2.5, zenith: C('#38618f'), away: C('#7a92aa'), glow: C('#cf8e6c'), sea: C('#20506f'), light: 1.5, sun: 1.6, tint: C('#ffc59a') },
  { h: 1, zenith: C('#5587b5'), away: C('#a3b6c4'), glow: C('#f0bd8a'), sea: C('#2a6384'), light: 1.9, sun: 2.6, tint: C('#ffd9ab') },
];
const now = { zenith: C(0), away: C(0), glow: C(0), sea: C(0), tint: C(0), light: 1, sun: 1 };
function look(h) {
  let i = 1; while (i < LOOK.length - 1 && LOOK[i].h < h) i++;
  const a = LOOK[i - 1], b = LOOK[i], k = clamp((h - a.h) / (b.h - a.h), 0, 1);
  for (const n of ['zenith', 'away', 'glow', 'sea', 'tint']) now[n].copy(a[n]).lerp(b[n], k);
  now.light = lerp(a.light, b.light, k); now.sun = lerp(a.sun, b.sun, k);
}

const noise = cloudNoise(), noiseTex = new THREE.DataTexture(noise.d, noise.N, noise.N);
Object.assign(noiseTex, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, needsUpdate: true });
const cloudRT = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false });
const f1 = n => n.toFixed(4), moonDir = new THREE.Vector3(), swellTo = (WEATHER.swellFrom + 180) * Math.PI / 180;

const U = { zenith: { value: now.zenith }, away: { value: now.away }, glow: { value: now.glow }, sea: { value: now.sea },
  sun: { value: sunDir }, moon: { value: moonDir }, night: { value: 1 }, under: { value: 0 }, cam: { value: new THREE.Vector3() },
  flatMap: { value: 0 }, lines: { value: 1 }, time: { value: 0 }, disc: { value: 0 }, noiseTex: { value: noiseTex }, cloudTex: { value: cloudRT.texture },
  drift: { value: new THREE.Vector2() }, clearD: { value: 100 }, screen: { value: new THREE.Vector2(1, 1) },
  camRot: { value: new THREE.Matrix3() }, lens: { value: new THREE.Vector4() } };

const SKY = `uniform vec3 zenith,away,glow,sun; uniform float disc;
vec3 sky(vec3 d){ float up=max(d.y,0.); vec2 s=normalize(sun.xz), v=normalize(d.xz+1e-5);
  float toward=pow(max(dot(s,v)*.5+.5,0.),6.);
  vec3 hor=mix(away,glow,toward); vec3 c=mix(hor,zenith,1.-exp(-up*4.5));
  c+=glow*.35*toward*exp(-up*14.); return c; }`;

// Clouds: a pattern of where cloud is, how high its base sits and how deep it goes.
// Cloud is cleared between the camera and what it's looking at (clearD), so it never hides the subject.
const CLOUD = `uniform sampler2D noiseTex; uniform vec2 drift; uniform float clearD,under,flatMap;
float hazeAt(float d,float y){ return 1.-exp(-d/max(${f1(WEATHER.visibility / 3.912)},y*7.)); }
float coverAt(vec2 p){ return mix(${f1(WEATHER.cover)},${f1(WEATHER.coverMidway)},smoothstep(8e4,4e5,dot(p,vec2(.719,.695)))); }
vec2 cloudAt(vec2 p,float lod){ vec4 m=textureLod(noiseTex,(p-drift)/vec2(${f1(TILE[0])},${f1(TILE[1])}),lod);
  return vec2(${f1(WEATHER.base[0])}+${f1(WEATHER.base[1] - WEATHER.base[0])}*m.b, ${f1(WEATHER.thick)}*pow(clamp((m.r-1.+coverAt(p))/.6,0.,1.),.6)); }
float density(vec3 q,float t,out float v){ float lod=log2(max(1.,t*.0022/40.)); vec2 c=cloudAt(q.xz,lod); v=(q.y-c.x)/max(c.y,1.);
  if(v<0.||v>1.) return 0.;
  float b=textureLod(noiseTex,(q.xz-drift)/2600.+vec2(q.y*.00021,-q.y*.00017),max(0.,lod+2.)).g*.65+textureLod(noiseTex,(q.xz-drift)/610.+q.y*.0009,max(0.,lod+3.)).g*.35;
  float s=smoothstep(0.,.1,v)*(1.-smoothstep(.35,1.,v));
  return clamp(s*1.7-b*.95,0.,1.)*smoothstep(40.,160.,c.y)*smoothstep(clearD*.9,clearD*1.15+150.,t)*(1.-flatMap); }
bool slab(vec3 o,vec3 d,out float a,out float b){ float lo=${f1(WEATHER.base[0])},hi=${f1(WEATHER.base[1] + WEATHER.thick)};
  float dy=abs(d.y)<1e-5?1e-5:d.y; a=(lo-o.y)/dy; b=(hi-o.y)/dy; if(a>b){ float s=a; a=b; b=s; } a=max(a,0.); return b>a; }`;

const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), new THREE.ShaderMaterial({
  uniforms: U, side: THREE.BackSide, depthWrite: false, depthTest: false,
  vertexShader: 'varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.); gl_Position=p.xyww; }',
  fragmentShader: `varying vec3 d; uniform vec3 moon; uniform float night; ${SKY} void main(){ vec3 n=normalize(d); vec3 c=sky(n);
    c+=vec3(1.,.75,.45)*smoothstep(.99990,.99997,dot(n,normalize(sun)))*disc;
    vec3 m=normalize(moon), sx=normalize(sun-m*dot(sun,m)), sy=cross(m,sx); float R=.0048;
    if(dot(n,m)>.99){ vec2 q=vec2(dot(n,sx),dot(n,sy))/R; float e=1.-smoothstep(.85,1.1,length(q));
      float lit=smoothstep(-.12,.12,q.x+.26*sqrt(max(0.,1.-q.y*q.y)));
      c+=vec3(.95,.93,.85)*(e*lit*(.35+.65*night)+night*.05*exp(-length(q)*.35)); }
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
  }` }));
dome.renderOrder = -20; dome.frustumCulled = false; scene.add(dome);

// The sea: rings that follow the camera, finer close in. Swell and chop are in the shading.
const radii = [0, 30, 120, 500, 2e3, 8e3, 3e4, 1.2e5, 6e5, 3.5e6, 3e7], SEG = 64, pos = [], idx = [];
for (const r of radii) for (let i = 0; i <= SEG; i++) pos.push(r * Math.sin(i / SEG * 2 * Math.PI), 0, r * Math.cos(i / SEG * 2 * Math.PI));
for (let j = 0; j < radii.length - 1; j++) for (let i = 0; i < SEG; i++) { const a = j * (SEG + 1) + i, b = a + SEG + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
const seaGeo = new THREE.BufferGeometry(); seaGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); seaGeo.setIndex(idx);
// Each wave: length in metres, height in metres, degrees off the swell's direction.
const WAVES = [[140, 1.7, 0], [97, .9, 14], [63, .5, -22], [31, .26, 35], [17, .15, -48], [8.3, .07, 70], [4.1, .035, -95]];
const waveCode = WAVES.map(([L, H, a]) => { const k = 2 * Math.PI / L, d = swellTo + a * Math.PI / 180, w = Math.sqrt(9.81 * k);
  return `wave(w,vec2(${f1(Math.sin(d))},${f1(-Math.cos(d))}),${k.toFixed(5)},${f1(H / 2 * k)},${f1(w)},px,g,lost);`; }).join('');
const sea = new THREE.Mesh(seaGeo, new THREE.ShaderMaterial({ uniforms: U, depthWrite: false, side: THREE.DoubleSide,
  vertexShader: 'varying vec3 l; void main(){ l=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `varying vec3 l; uniform vec3 cam,sea,moon; uniform float time,lines,night; ${SKY} ${CLOUD}
  float grid(vec2 p,float s){ vec2 q=p/s, w=fwidth(q)*1.1, g=abs(fract(q-.5)-.5)/w; return (1.-min(min(g.x,g.y),1.))*(1.-smoothstep(.12,.35,max(w.x,w.y))); }
  void wave(vec2 p,vec2 d,float k,float s,float w,float px,inout vec2 g,inout float lost){ float vis=1.-smoothstep(.6,2.2,px*k); float a=dot(p,d)*k-w*time;
    g+=d*s*cos(a)*vis; lost+=s*s*.5*(1.-vis); }
  void main(){ vec2 w=l.xz+cam.xz; float d=length(vec3(l.x,cam.y,l.z)); vec3 v=normalize(vec3(l.x,-cam.y,l.z));
    float px=max(length(dFdx(w)),length(dFdy(w))); vec2 g=vec2(0.); float lost=0.;
    vec2 bent=w+(texture2D(noiseTex,w/900.).rg-.5)*46.;
    { vec2 w=bent; ${waveCode} }
    float gust=texture2D(noiseTex,w/5200.).g; g*=.7+.6*gust;
    vec2 r1=texture2D(noiseTex,w/23.+time*.012).rg-.5, r2=texture2D(noiseTex,w/61.-time*.006).gr-.5; float fine=1.-smoothstep(.15,1.2,px);
    g+=(r1*.10+r2*.10)*fine; lost+=.0025*(1.-fine);
    vec3 n=normalize(vec3(-g.x,1.,-g.y)); float c0=max(dot(-v,n),0.), fr=.02+.98*pow(1.-c0,5.)/(1.+lost*40.);
    vec3 r=reflect(v,n); r.y=abs(r.y)+sqrt(lost)*.9; r=normalize(r);
    vec2 hit=w+r.xz/max(r.y,.06)*700.; float cv=smoothstep(60.,260.,cloudAt(hit,3.).y)*(1.-flatMap), tow=pow(max(dot(normalize(r.xz),normalize(sun.xz))*.5+.5,0.),6.);
    vec3 grey=mix(away,zenith,.5)*.62+glow*tow*.16*under; vec3 ref=mix(sky(r),grey,cv*.85*smoothstep(0.,.12,r.y));
    vec3 c=sea*(.62+.5*dot(n,normalize(vec3(sun.x,.55,sun.z))))*(1.-.18*cv); c=mix(c,ref,clamp(fr,0.,.92));
    float sp=220./(1.+lost*9000.); c+=vec3(.85,.88,.95)*night*.55*pow(max(dot(r,moon),0.),sp)*(1.-cv)*(sp/220.*.8+.2);
    c+=vec3(1.,.62,.32)*disc*.5*pow(max(dot(r,normalize(sun+vec3(0.,.02,0.))),0.),sp*.6)*(1.-cv*.6);
    c=mix(c,mix(sky(vec3(v.x,.001,v.z)),mix(away,glow,.03),smoothstep(.35,.95,-v.y)),hazeAt(d,cam.y));
    vec3 chart=vec3(.055,.17,.28); chart+=vec3(.05,.08,.1)*grid(w,185200.)*lines;
    c+=vec3(.05,.07,.08)*grid(w,10000.)*smoothstep(6000.,16000.,cam.y)*(1.-flatMap)*lines;
    c=mix(c,chart,flatMap); gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
  }` }));
sea.renderOrder = -10; sea.frustumCulled = false; scene.add(sea);

// Coastlines, on the wide map only.
const land = new THREE.Mesh(new THREE.ShapeGeometry(LAND.map(l => { const p = []; for (let i = 0; i < l.length; i += 2) { const { e, n } = spot([l[i], l[i + 1]]); p.push(new THREE.Vector2(e, n)); } return new THREE.Shape(p); })),
  new THREE.MeshBasicMaterial({ color: '#8c8468', transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide }));
land.rotation.x = -Math.PI / 2; land.renderOrder = -7; land.frustumCulled = false; scene.add(land);

// The clouds are worked out at low resolution, then laid over sea and sky; ships and planes go on top,
// each hidden by however much cloud lies in front of it.
const flat = new THREE.PlaneGeometry(2, 2), cloudScene = new THREE.Scene(), flatCam = new THREE.Camera();
const cloudPass = new THREE.Mesh(flat, new THREE.ShaderMaterial({ uniforms: U, depthTest: false, depthWrite: false,
  vertexShader: 'varying vec2 u; void main(){ u=position.xy; gl_Position=vec4(position.xy,0.,1.); }',
  fragmentShader: `varying vec2 u; uniform vec3 cam; uniform mat3 camRot; uniform vec4 lens; ${SKY} ${CLOUD}
  void main(){ vec3 d=normalize(camRot*vec3((u+lens.zw)*lens.xy,-1.)); float a,b; gl_FragColor=vec4(0.); if(flatMap>.99||!slab(cam,d,a,b)) return;
    b=min(b,a+60000.); if(d.y<0.) b=min(b,-cam.y/d.y); a=max(a,clearD*.9); if(b<=a||a>90000.) return;
    float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))), T=1.; vec3 C=vec3(0.);
    float tow=pow(max(dot(normalize(d.xz+1e-5),normalize(sun.xz))*.5+.5,0.),4.); vec3 amb=mix(away,zenith,.5), hz=sky(vec3(d.x,.001,d.z));
    const int N=44; float ds;
    for(int i=0;i<N;i++){ float f=(float(i)+j)/float(N), s=a+(b-a)*f*f; ds=(b-a)*2.*max(f,.01)/float(N); // finer steps close in
       vec3 p=cam+d*s; float v, k=density(p,s,v);
      if(k>.001){ float al=1.-exp(-k*.022*ds), v2, side=density(p+vec3(sun.x,.12,sun.z)*220.,s,v2);
        vec3 lit=mix(amb*.56,mix(amb*1.5,glow,(.06+.42*tow)*under),smoothstep(.0,.9,v)); lit+=glow*(1.-side)*under*(.04+.42*tow)*(1.-.5*v); lit*=1.-.22*k*(1.-v);
        lit=mix(lit,hz,hazeAt(s,cam.y)); C+=T*al*lit; T*=1.-al; if(T<.02) break; } }
    gl_FragColor=vec4(C,1.-T); }` }));
cloudPass.frustumCulled = false; cloudScene.add(cloudPass);
const cloudLay = new THREE.Mesh(flat, new THREE.ShaderMaterial({ uniforms: U, depthTest: false, depthWrite: false,
  blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  vertexShader: 'varying vec2 u; void main(){ u=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }',
  // The screen holds display colours, so cloud colour is converted before it's blended in.
  fragmentShader: `varying vec2 u; uniform sampler2D cloudTex; void main(){ vec2 e=1.1/vec2(textureSize(cloudTex,0)); vec4 c=(texture2D(cloudTex,u+e)+texture2D(cloudTex,u-e)+texture2D(cloudTex,u+vec2(e.x,-e.y))+texture2D(cloudTex,u+vec2(-e.x,e.y)))*.25; vec3 k=c.rgb/max(c.a,.001); gl_FragColor=vec4(k,1.);
    #include <colorspace_fragment>
    gl_FragColor=vec4(gl_FragColor.rgb*c.a,c.a); }` }));
cloudLay.renderOrder = -8; cloudLay.frustumCulled = false; scene.add(cloudLay);
export function renderClouds(renderer) { renderer.setRenderTarget(cloudRT); renderer.render(cloudScene, flatCam); renderer.setRenderTarget(null); }
export function resizeClouds(w, h, k) { k = Math.min(k, Math.sqrt(3e5 / (w * h))); cloudRT.setSize(Math.max(2, w * k | 0), Math.max(2, h * k | 0)); }

// Gives any material the same haze and cloud as the sea. `glass` ones fade out instead of turning grey.
function inAir(m, glass) {
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec3 vWP;\nvoid main() {').replace('#include <project_vertex>', `#include <project_vertex>
      { vec4 q=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        q=instanceMatrix*q;
      #endif
      vWP=(modelMatrix*q).xyz; }`);
    s.fragmentShader = s.fragmentShader.replace('void main() {', `varying vec3 vWP; uniform vec3 cam; uniform vec2 screen; uniform sampler2D cloudTex; ${SKY} ${CLOUD}
      float veil(){ vec3 r=vWP-cam; float L=length(r),a,b,T=0.,v; r/=L; if(!slab(cam,r,a,b)) return 1.; b=min(b,L); if(b<=a) return 1.; float ds=(b-a)/12.;
        for(int i=0;i<12;i++){ float t=a+ds*(float(i)+.5); T+=density(cam+r*t,t,v)*ds; } return exp(-T*.022); }
      void main() {`).replace('#include <opaque_fragment>', `#include <opaque_fragment>
      { vec3 r=vWP-cam; float h=hazeAt(length(r),cam.y), T=veil(); ${glass ? 'gl_FragColor.a*=T*(1.-h);'
        : `vec4 k=texture2D(cloudTex,gl_FragCoord.xy/screen); vec3 cc=k.a>.02?k.rgb/k.a:away;
        gl_FragColor.rgb=mix(cc,mix(gl_FragColor.rgb,sky(vec3(r.x,.001*length(r),r.z)),h),T);`} }`); };
  return m;
}

const hemi = new THREE.HemisphereLight('#cfe0f2', '#2b3d4c', 1), sun = new THREE.DirectionalLight('#fff', 1);
scene.add(hemi, sun, sun.target);

// ---- Shapes --------------------------------------------------------------
// Models point north (-z) with the right-hand side at +x.
function paint(g, hex) {
  const c = C(hex), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.toArray(a, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g.index ? g.toNonIndexed() : g;
}
const box = (w, h, l, x, y, z, hex) => paint(new THREE.BoxGeometry(w, h, l).translate(x, y, z), hex);
const disc = (r, x, y, z, hex) => paint(new THREE.CircleGeometry(r, 28).rotateX(-Math.PI / 2).translate(x, y, z), hex);
const tube = (r, h, x, y, z, hex) => paint(new THREE.CylinderGeometry(r, r, h, 14).translate(x, y, z), hex);
function hull(len, beam, h, hex) {
  const s = new THREE.Shape(), b = beam / 2, L = len / 2;
  s.moveTo(0, L); s.quadraticCurveTo(b * .75, L * .72, b, L * .35); s.lineTo(b, -L * .55); s.quadraticCurveTo(b * .95, -L * .9, b * .5, -L);
  s.lineTo(-b * .5, -L); s.quadraticCurveTo(-b * .95, -L * .9, -b, -L * .55); s.lineTo(-b, L * .35); s.quadraticCurveTo(-b * .75, L * .72, 0, L);
  return paint(new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 8 }).rotateX(-Math.PI / 2), hex);
}
const GREY = '#6f7880', DARK = '#525b63', WOOD = '#b1935f', RED = '#c4161c', IVORY = '#ece8dc';

const USGREY = '#5d6c7c', USDARK = '#46535f', USDECK = '#56636e';
function usCarrier(s) { // Yorktown class: blue-stained deck, island with the funnel in it to starboard, no red sun
  const [dl, dw, dh] = s.deck, parts = [hull(s.len, s.beam * .92, dh * .62, USGREY)];
  parts.push(box(dw * .8, dh * .4, dl * .78, 0, dh * .74, dl * .02, USDARK), box(dw, 1.2, dl, 0, dh - .6, 0, USDECK));
  for (const x of [-.3, 0, .3]) parts.push(box(.5, .1, dl * .94, x * dw, dh + .05, 0, '#aab4bb'));
  for (const z of [-.27, .05, .33]) parts.push(box(dw * .55, .1, 14, 0, dh + .06, z * dl, '#4a555f')); // lifts
  const ix = dw / 2 + 2.5; parts.push(box(7, 7, 38, ix, dh + 3.5, -dl * .04, USGREY), box(6, 10, 18, ix, dh + 12, dl * .005, USGREY), box(5.5, 6, 9, ix, dh + 10, -dl * .1, USGREY), tube(.6, 20, ix, dh + 24, -dl * .07, USDARK));
  return parts;
}
function carrier(s) {
  const [dl, dw, dh] = s.deck, top = dh, side = s.island, f = -1, parts = [hull(s.len, s.beam * .92, dh * .62, GREY)];
  parts.push(box(dw * .8, dh * .4, dl * .78, 0, dh * .74, dl * .02, DARK), box(dw, 1.2, dl, 0, top - .6, 0, WOOD));
  for (const x of [-.32, 0, .32]) parts.push(box(.6, .1, dl * .94, x * dw, top + .05, 0, IVORY)); // deck lines
  for (const z of [-.24, .08, .36]) parts.push(box(dw * .42, .1, dw * .42, 0, top + .06, z * dl, '#9b8154')); // lifts
  const sz = f * dl * .42, sr = dw * .31;
  parts.push(box(dw * .98, .12, dw * .85, 0, top + .1, sz, s.sun === 'box' ? IVORY : WOOD));
  if (s.sun !== 'box') parts.push(disc(sr * 1.1, 0, top + .19, sz, IVORY));
  parts.push(disc(sr, 0, top + .22, sz, RED));
  for (let i = 0; i < 6; i++) parts.push(box(dw, .1, 1.3, 0, top + .08, dl / 2 - 1.5 - i * 2.8, i % 2 ? IVORY : RED)); // stern stripes
  const iz = -dl * (side < 0 ? .02 : .2), ix = side * (dw / 2 + 1.5);
  parts.push(box(6, 9, 16, ix, top + 4, iz, GREY), box(4.5, 5, 9, ix, top + 11, iz - 1, GREY), tube(.5, 15, ix, top + 20, iz + 4, DARK));
  parts.push(box(7, 5, 18, dw / 2 + 3.5, top - 4, dl * .06, DARK)); // funnel, always to starboard
  return parts;
}
function warship(s) {
  const GREY = s.us ? USGREY : '#6f7880', DARK = s.us ? USDARK : '#525b63';
  const L = s.len, b = s.beam, big = s.type === 'battleship', dd = s.type === 'destroyer', h = big ? 8 : dd ? 4 : 6.5;
  const parts = [hull(L, b, h, GREY)];
  const mid = b * .5, tw = big ? 9 : dd ? 3.4 : 6;
  parts.push(box(mid, h * .9, L * .26, 0, h * 1.4, 0, DARK), box(mid * .8, h * 2, L * .06, 0, h * 2.4, -L * .13, GREY), tube(mid * .2, h * 2.4, 0, h * 2.8, -L * .135, DARK));
  for (const z of big ? [-.02, .09] : dd ? [-.03, .08] : [-.01]) parts.push(tube(b * .15, h * 1.7, 0, h * 2, L * z, DARK));
  const guns = { battleship: [[-.33, 0], [-.25, 1], [.22, 1], [.33, 0]], 'heavy cruiser': [[-.36, 0], [-.31, 1], [-.26, 0], [-.21, 0]],
    'light cruiser': [[-.36, 0], [-.3, 1], [.2, 0], [.3, 0]], destroyer: [[-.33, 0], [.27, 1], [.35, 0]] }[s.type];
  for (const [z, up] of guns) { const y = h + 1.2 + up * h * .4, dir = z < 0 ? -1 : 1;
    parts.push(box(tw, h * .4, tw * 1.1, 0, y, L * z, GREY));
    for (const x of [-.2, .2]) parts.push(box(tw * .1, tw * .1, tw * 1.5, x * tw, y, L * z + dir * tw * 1.1, DARK)); }
  if (s.type === 'heavy cruiser' && !s.us) parts.push(box(b * .8, .6, L * .3, 0, h + .4, L * .32, '#7d6a4c')); // floatplane deck aft
  return parts;
}
const solid = inAir(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
const wakeMat = inAir(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide }), true);
function wake(s) {
  const p = [], c = [], n = 14, L = s.len * 5, col = [.72, .82, .88];
  const row = i => { const k = i / n, w = s.beam * (.42 + k * 1.5); return [w, s.len * .42 + k * L, .5 * (1 - k) ** 1.6]; };
  for (let i = 0; i < n; i++) { const [a, z, o] = row(i), [b, y, q] = row(i + 1);
    for (const [X, Z, O] of [[-a, z, o], [a, z, o], [-b, y, q], [a, z, o], [b, y, q], [-b, y, q]]) { p.push(X, 0, Z); c.push(...col, O); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 4));
  const m = new THREE.Mesh(g, wakeMat); m.position.y = .2; m.renderOrder = -5; return m;
}
const shipMesh = new Map(), deckLights = [], lamps = [];
for (const s of [...ships, ...usShips]) {
  const g = new THREE.Group(); g.add(new THREE.Mesh(mergeGeometries(s.deck ? s.us ? usCarrier(s) : carrier(s) : warship(s)), solid), wake(s));
  if (s.deck && !s.us) { // white along the centre and edges, red at the stern
    const [dl, dw, dh] = s.deck, p = [], c = [];
    for (let i = 0; i <= 22; i++) for (const x of [-.48, 0, .48]) { p.push(x * dw, dh + .5, (i / 22 - .5) * dl * .97); c.push(1, .95, .8); }
    for (let i = 0; i <= 8; i++) { p.push((i / 8 - .5) * dw, dh + .3, dl / 2 + .4); c.push(1, .12, .08); }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); q.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    const L = LAUNCHES.find(l => l.ship === s.id), pts = new THREE.Points(q, inAir(new THREE.PointsMaterial({ size: .7, vertexColors: true, transparent: true, depthWrite: false }), true));
    pts.userData = { on: at(4, 22), off: L.t + LAUNCH_SPAN + 60 }; deckLights.push(pts); g.add(pts);
  }
  if (s.deck && !s.us) { // the signal lamp, on the front of the bridge: use reported (P 173, 177), flashes invented
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute([s.island * (s.deck[1] / 2 + 1.5), s.deck[2] + 14.5, -s.deck[0] * (s.island < 0 ? .02 : .2) - 5], 3));
    const m = new THREE.Points(q, inAir(new THREE.PointsMaterial({ color: '#fff3d0', size: 6, map: round(), sizeAttenuation: false, transparent: true, depthWrite: false }), true)); m.frustumCulled = false; lamps.push(m); g.add(m);
  }
  if (s.parked) deckload(s, g);
  scene.add(g); shipMesh.set(s, g);
}

function plane(type) {
  const big = { pby: { len: 19.5, span: 31.7 }, b17: { len: 22.7, span: 31.6 } }[type], us = big || type === 'sbd', { len: L, span: W } = big ?? (us ? SBD : TYPES[type]), r = L * .07, body = { zero: '#b9bfba', val: '#a9aa98', kate: '#3f5a43', jake: '#48604a', dave: '#8f988f', sbd: '#5f7689', pby: '#5f7689', b17: '#5c6350' }[type];
  const parts = [paint(new THREE.CylinderGeometry(r * .35, r, L * .7, 10).rotateX(Math.PI / 2).translate(0, 0, L * .15), body),
    paint(new THREE.CylinderGeometry(r, r * 1.05, L * .3, 10).rotateX(Math.PI / 2).translate(0, 0, -L * .33), '#2c3033')];
  const chord = L * .22, wing = new THREE.Shape(); // tapered wing seen from above
  wing.moveTo(-W / 2, -chord * .2); wing.lineTo(0, -chord * .55); wing.lineTo(W / 2, -chord * .2); wing.lineTo(W / 2, chord * .25); wing.lineTo(0, chord * .5); wing.lineTo(-W / 2, chord * .25);
  parts.push(paint(new THREE.ExtrudeGeometry(wing, { depth: .18, bevelEnabled: false }).rotateX(Math.PI / 2).translate(0, -r * .4, -L * .13), body));
  parts.push(box(W * .36, .12, L * .11, 0, r * .3, L * .44, body), box(.14, L * .15, L * .13, 0, L * .08, L * .43, body));
  parts.push(box(r * .9, r * .8, L * (type === 'zero' ? .2 : .36), 0, r * .9, -L * .02, '#26343d'));
  if (big) for (const x of type === 'pby' ? [-.1, .1] : [-.3, -.15, .15, .3]) parts.push(paint(new THREE.CylinderGeometry(.75, .75, 3.4, 10).rotateX(Math.PI / 2).translate(x * W, -r * .3, -L * .22), '#2c3033')); // engines
  if (us) for (const x of [-.36, .36]) { // white star on a blue disc
    const star = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = chord * (i % 2 ? .13 : .33), a = i * Math.PI / 5; star[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); }
    parts.push(disc(chord * .34, x * W, -r * .4 + .03, -L * .13, '#1f3a63'), paint(new THREE.ShapeGeometry(star).rotateX(-Math.PI / 2).translate(x * W, -r * .4 + .06, -L * .13), '#eef1f2')); }
  else for (const x of [-.37, .37]) parts.push(disc(chord * .3, x * W, -r * .4 + .03, -L * .13, RED), paint(new THREE.CircleGeometry(chord * .3, 20).rotateX(Math.PI / 2).translate(x * W, -r * .4 - .22, -L * .13), RED));
  if (type === 'jake') for (const x of [-1.6, 1.6]) parts.push(box(.7, .8, L * .72, x, -2, -L * .1, DARK), box(.15, 1.6, 1.2, x, -1, -L * .1, DARK));
  else if (type === 'dave') parts.push(box(1, .9, L * .85, 0, -2, -L * .1, DARK), box(.2, 1.6, 1.4, 0, -1, -L * .1, DARK), box(W * .9, .15, chord * .8, 0, 1.6, -L * .16, body));
  else if (type === 'val') for (const x of [-1.8, 1.8]) parts.push(box(.35, 1.3, .9, x, -1, -L * .15, DARK));
  if (type === 'kate') parts.push(paint(new THREE.CylinderGeometry(.24, .24, 2.8, 8).rotateX(Math.PI / 2).translate(0, -r - .3, -L * .1), DARK));
  return mergeGeometries(parts);
}
// Dive bombers waiting on Enterprise and Hornet: that they waited on deck is documented (Bates); how many and in what order is estimated.
function deckload(s, g) {
  const m = new THREE.InstancedMesh(plane('sbd'), solid, s.parked), M = new THREE.Matrix4(); m.frustumCulled = false;
  for (let i = 0; i < s.parked; i++) m.setMatrixAt(i, M.makeTranslation([0, -8, 8][i % 3], s.deck[2] + 1.6, s.deck[0] / 2 - 8 - (i / 3 | 0) * SBD.row - (i % 3 ? 5 : 0)));
  g.add(m);
}
const fleetOf = {};
for (const type of Object.keys(TYPES)) {
  const list = planes.filter(p => p.type === type), m = new THREE.InstancedMesh(plane(type), solid, list.length);
  m.frustumCulled = false; scene.add(m); fleetOf[type] = { list, m };
}

// The American planes in the air.
const flights = Object.entries(Object.groupBy(places.filter(p => p.flight), p => p.type)).map(([type, list]) => { const m = new THREE.InstancedMesh(plane(type), solid, list.length); m.frustumCulled = false; scene.add(m); return { list, m }; });

// ---- Midway --------------------------------------------------------------
const midway = places.find(p => p.id === 'midway'), atoll = new THREE.Group(); atoll.position.set(midway.e, 0, -midway.n); scene.add(atoll);
{ const shape = pts => new THREE.Shape(pts.map(([e, n]) => new THREE.Vector2(e, n))), up = g => g.rotateX(-Math.PI / 2), parts = [];
  const slab = (pts, high, slope, hex, base = 0) => parts.push(paint(up(new THREE.ExtrudeGeometry(shape(pts), { depth: .1, bevelEnabled: true, bevelSize: slope, bevelOffset: -slope, bevelThickness: high / 2, bevelSegments: 2 })).translate(0, base + high / 2, 0), hex));
  const level = (e, n) => ISLANDS[e < 0 ? 0 : 1].high;
  for (const { shore, high } of ISLANDS) slab(shore, high, high > 2 ? 26 : 8, '#d8cba6');
  SCRUB.forEach((s, i) => slab(s, i < 2 ? 5 : 2.5, 14, '#4d5f42', i < 2 ? 4.6 : 2));
  PAVED.forEach(({ a, b, w }, i) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); parts.push(paint(new THREE.BoxGeometry(w, .3, L).rotateY(-Math.atan2(b[0] - a[0], b[1] - a[1])).translate((a[0] + b[0]) / 2, level(a[0]) + .25 + (i % 3) * .1, -(a[1] + b[1]) / 2), i < 3 ? '#8f8b80' : '#a29b88')); });
  for (const { at: [e, n], w, l, h, turn, round } of BUILDINGS) { const y = level(e) + h / 2; parts.push(round ? paint(new THREE.CylinderGeometry(w / 2, w / 2, h, 18).translate(e, y, -n), '#8b9295') : paint(new THREE.BoxGeometry(w, h, l).rotateY(-turn * Math.PI / 180).translate(e, y, -n), h > 12 ? '#8d8d86' : '#a59f90')); }
  atoll.add(new THREE.Mesh(mergeGeometries(parts), solid));
  const shallow = inAir(new THREE.MeshBasicMaterial({ color: '#5fb0ae', transparent: true, opacity: .34, depthWrite: false, side: THREE.DoubleSide }), true), foam = inAir(new THREE.MeshBasicMaterial({ color: '#dfe9ea', transparent: true, opacity: .5, depthWrite: false, side: THREE.DoubleSide }), true);
  const water = new THREE.Mesh(up(new THREE.ShapeGeometry(shape(LAGOON))), shallow); water.position.y = .15; water.renderOrder = -6; water.userData.water = true; atoll.add(water);
  for (const line of REEF) { const c = new THREE.CatmullRomCurve3(line.map(([e, n]) => new THREE.Vector3(e, 0, -n))), p = [], N = 120; // surf along the reef, uneven in width
    for (let i = 0; i <= N; i++) { const q = c.getPoint(i / N), d = c.getTangent(i / N), w = 55 + 45 * Math.abs(Math.sin(i * 1.7) * Math.sin(i * .6 + 1)); p.push([q.x - d.z * w, q.z + d.x * w], [q.x + d.z * w, q.z - d.x * w]); }
    const v = []; for (let i = 0; i < N * 2; i++) for (const [x, z] of [p[i], p[i + 1], p[i + 2]]) v.push(x, 0, z);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); const m = new THREE.Mesh(g, foam); m.position.y = .4; m.renderOrder = -5; atoll.add(m); } }

// The officer with the red lantern, on Akagi's deck ahead of Shirane's fighter. The lantern and the circle are reported (P 178);
// where the officer stood is estimated.
const LANTERN = [at(4, 25, 44), at(4, 26, 3)], officer = new THREE.Group(), glow = [];
{ const a = find('akagi'), z = -(find('akagi-f-0').spot + 13); officer.position.set(-9.5, a.deck[2] + .1, z);
  officer.add(new THREE.Mesh(mergeGeometries([box(.5, .85, .35, 0, .43, 0, '#d9dcd8'), box(.6, .65, .4, 0, 1.15, 0, '#e8eae6'), box(.28, .3, .28, 0, 1.65, 0, '#b98d6d'), box(.32, .1, .34, 0, 1.83, 0, '#e8eae6')]), solid));
  for (const [size, opacity] of [[.8, 1], [3.6, .4]]) { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0], 3));
    const m = new THREE.Points(q, inAir(new THREE.PointsMaterial({ color: '#ff3020', size, map: round(), transparent: true, opacity, depthWrite: false }), true)); m.frustumCulled = false; glow.push(m); officer.add(m); }
  shipMesh.get(a).add(officer); }
function round() { const n = 32, d = new Uint8Array(n * n * 4); for (let i = 0; i < n * n; i++) { const r = Math.hypot(i % n - 15.5, (i / n | 0) - 15.5) / 16; d.set([255, 255, 255, 255 * clamp((1 - r) * 2.2, 0, 1)], i * 4); } const t = new THREE.DataTexture(d, n, n); t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; }

// Lamps. Around 4:00 the other three carriers report to Akagi in turn, and she answers; before 4:26 she orders the launch,
// and each acknowledges (P 173, 177). Which carrier signals in which minute, and the flashes, are invented.
function lampOn(i, t) { // i: 0 Akagi, 1 Kaga, 2 Hiryu, 3 Soryu
  const n = Math.floor(t / 16), s = t - n * 16, flash = (() => { const x = Math.sin(Math.floor(t / .22) * 173.7 + i * 311.7) * 43758.5; return x - Math.floor(x) < .55; })();
  if (t >= at(4, 25, 32) && t < at(4, 26, 4)) return i === 0 ? flash && t < at(4, 25, 56) : flash && t > at(4, 25, 54) + i * 2 && t < at(4, 25, 56) + i * 2;
  if (t > at(4, 25) || n % 5 === 4) return false; const who = 1 + n % 5 % 3; return flash && (i === who ? s < 9 : i === 0 && s > 10.5 && s < 12.5);
}

const P = {}, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), V = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1), NONE = new THREE.Vector3(1e-6, 1e-6, 1e-6), AQUA = C('#5fb0ae'), FOAM = C('#dfe9ea');
export function setPixels(w, h) { U.screen.value.set(w, h); }
export function update(t, camera, dist, sec, chart = 1) { // chart: strength of the grid lines and flat map, 0 to 1
  const h = sunHeight(t); look(h);
  const b = SUN_BEARING * Math.PI / 180, a = h * Math.PI / 180;
  sunDir.set(Math.sin(b) * Math.cos(a), Math.sin(a), -Math.cos(b) * Math.cos(a)); U.disc.value = clamp((h + 1.2) / .8, 0, 1) * 1.5;
  U.cam.value.copy(camera.position); U.time.value = sec % 5000; U.lines.value = chart; U.flatMap.value = chart * THREE.MathUtils.smoothstep(Math.log10(Math.max(1, camera.position.y)), 5.02, 5.4);
  const [mh, mb] = moonAt(t).map(x => x * Math.PI / 180); moonDir.set(Math.sin(mb) * Math.cos(mh), Math.sin(mh), -Math.cos(mb) * Math.cos(mh));
  U.night.value = clamp((-h - 3) / 8, 0, 1); U.under.value = clamp((h + 9) / 7, 0, 1); U.clearD.value = dist;
  const to = (WEATHER.windFrom + 180) * Math.PI / 180, blown = WEATHER.wind * (t - 16200); U.drift.value.set(Math.sin(to) * blown, -Math.cos(to) * blown);
  U.camRot.value.setFromMatrix4(camera.matrixWorld); const e = camera.projectionMatrix.elements; U.lens.value.set(1 / e[0], 1 / e[5], e[8], e[9]);
  land.material.opacity = U.flatMap.value; land.visible = U.flatMap.value > .01;
  sea.position.set(camera.position.x, 0, camera.position.z); dome.position.copy(camera.position);
  hemi.intensity = now.light * 1.25; sun.intensity = now.sun; sun.color.copy(now.tint);
  sun.position.copy(camera.position).add(V.set(sunDir.x, Math.max(sunDir.y, .16), sunDir.z).multiplyScalar(1000)); sun.target.position.copy(camera.position);
  sun.target.updateMatrixWorld();
  const near = dist < 90000;
  for (const [s, g] of shipMesh) { g.visible = near; if (near) { pose(s, t, P); g.position.set(P.x, 0, P.z); g.rotation.y = -P.heading; } }
  atoll.visible = U.flatMap.value < .6 && Math.hypot(camera.position.x - midway.e, camera.position.z + midway.n) < 3e5; for (const m of atoll.children) if (m.renderOrder) m.material.color.copy(m.userData.water ? AQUA : FOAM).multiplyScalar(clamp(.12 + now.light * .45, 0, 1));
  for (const { list, m } of flights) { m.visible = dist < 90000 && t > list[0].t; if (!m.visible) continue;
    list.forEach((p, i) => { pose(p, t, P); E.set(P.pitch, -P.heading, -P.bank); M.compose(V.set(P.x, P.y + 1.8, P.z), Q.setFromEuler(E), t < p.t ? NONE : ONE); m.setMatrixAt(i, M); }); m.instanceMatrix.needsUpdate = true; }
  lamps.forEach((m, i) => { m.visible = near && lampOn(i, t); });
  { const a = (t - LANTERN[0]) / 1.5 * 2 * Math.PI, on = t > LANTERN[0] && t < LANTERN[1]; officer.visible = near && dist < 3000 && t > at(4, 20) && t < at(4, 33); for (const m of glow) { m.visible = on; m.position.set(Math.sin(a) * .95, 1.5 + Math.cos(a) * .95, .3); } }
  for (const l of deckLights) { l.visible = near && t > l.userData.on && t < l.userData.off; }
  for (const { list, m } of Object.values(fleetOf)) { m.visible = near; if (!near) continue;
    list.forEach((p, i) => { pose(p, t, P); E.set(P.pitch, -P.heading, -P.bank); M.compose(V.set(P.x, P.y + 1.6, P.z), Q.setFromEuler(E), ONE); m.setMatrixAt(i, M); });
    m.instanceMatrix.needsUpdate = true; }
}
