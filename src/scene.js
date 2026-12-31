// Draws the sea, sky, ships and planes as plain shapes at true size.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ships, planes, pose, sunHeight, SUN_BEARING, TYPES } from './sim.js';
import { LAUNCHES, LAUNCH_SPAN, at } from './data.js';

export const scene = new THREE.Scene();
const lerp = THREE.MathUtils.lerp, clamp = THREE.MathUtils.clamp, C = h => new THREE.Color(h);
const sunDir = new THREE.Vector3();

// Colours by sun height. The night end is brighter than the real thing, so ships can be seen.
const LOOK = [
  { h: -12, zenith: C('#0c1a30'), away: C('#1b2d48'), glow: C('#2a3d5a'), sea: C('#0d2036'), light: .55, sun: .25, tint: C('#8fa9cf') },
  { h: -6.3, zenith: C('#1c375c'), away: C('#3d5674'), glow: C('#b4735c'), sea: C('#16354f'), light: 1.0, sun: .8, tint: C('#dcb39d') },
  { h: -2.5, zenith: C('#38618f'), away: C('#7a92aa'), glow: C('#ec9a63'), sea: C('#20506f'), light: 1.5, sun: 1.6, tint: C('#ffc59a') },
  { h: 1, zenith: C('#5587b5'), away: C('#a3b6c4'), glow: C('#fcc27f'), sea: C('#2a6384'), light: 1.9, sun: 2.6, tint: C('#ffd9ab') },
];
const now = { zenith: C(0), away: C(0), glow: C(0), sea: C(0), tint: C(0), light: 1, sun: 1 };
function look(h) {
  let i = 1; while (i < LOOK.length - 1 && LOOK[i].h < h) i++;
  const a = LOOK[i - 1], b = LOOK[i], k = clamp((h - a.h) / (b.h - a.h), 0, 1);
  for (const n of ['zenith', 'away', 'glow', 'sea', 'tint']) now[n].copy(a[n]).lerp(b[n], k);
  now.light = lerp(a.light, b.light, k); now.sun = lerp(a.sun, b.sun, k);
}

const U = { zenith: { value: now.zenith }, away: { value: now.away }, glow: { value: now.glow }, sea: { value: now.sea },
  sun: { value: sunDir }, cam: { value: new THREE.Vector3() }, map: { value: 0 }, lines: { value: 1 }, time: { value: 0 }, disc: { value: 0 } };
const SKY = `uniform vec3 zenith,away,glow,sun; uniform float disc;
vec3 sky(vec3 d){ float up=max(d.y,0.); vec2 s=normalize(sun.xz), v=normalize(d.xz+1e-5);
  float toward=pow(max(dot(s,v)*.5+.5,0.),3.);
  vec3 hor=mix(away,glow,toward); vec3 c=mix(hor,zenith,1.-exp(-up*4.5));
  c+=glow*.35*toward*exp(-up*14.); return c; }`;

const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), new THREE.ShaderMaterial({
  uniforms: U, side: THREE.BackSide, depthWrite: false, depthTest: false,
  vertexShader: 'varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.); gl_Position=p.xyww; }',
  fragmentShader: `varying vec3 d; ${SKY} void main(){ vec3 n=normalize(d); vec3 c=sky(n);
    c+=vec3(1.,.75,.45)*smoothstep(.99990,.99997,dot(n,normalize(sun)))*disc; gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
  }` }));
dome.renderOrder = -20; dome.frustumCulled = false; scene.add(dome);

// The sea: rings that follow the camera, finer close in.
const radii = [0, 30, 120, 500, 2e3, 8e3, 3e4, 1.2e5, 6e5, 3.5e6], SEG = 64, pos = [], idx = [];
for (const r of radii) for (let i = 0; i <= SEG; i++) pos.push(r * Math.sin(i / SEG * 2 * Math.PI), 0, r * Math.cos(i / SEG * 2 * Math.PI));
for (let j = 0; j < radii.length - 1; j++) for (let i = 0; i < SEG; i++) { const a = j * (SEG + 1) + i, b = a + SEG + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
const seaGeo = new THREE.BufferGeometry(); seaGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); seaGeo.setIndex(idx);
const sea = new THREE.Mesh(seaGeo, new THREE.ShaderMaterial({ uniforms: U, depthWrite: false, side: THREE.DoubleSide,
  vertexShader: 'varying vec3 l; void main(){ l=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `varying vec3 l; uniform vec3 cam,sea; uniform float map,time,lines; ${SKY}
  float h2(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); }
  float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y)-.5; }
  float grid(vec2 p,float s){ vec2 q=p/s, w=fwidth(q)*1.1, g=abs(fract(q-.5)-.5)/w; return (1.-min(min(g.x,g.y),1.))*(1.-smoothstep(.12,.35,max(w.x,w.y))); }
  void main(){ vec2 w=l.xz+cam.xz; float d=length(vec3(l.x,cam.y,l.z)); vec3 v=normalize(vec3(l.x,-cam.y,l.z));
    float px=max(fwidth(w.x),fwidth(w.y)), r=0.;
    r+=ns(w/vec2(9.,5.)+time*.35)*(1.-smoothstep(1.5,5.,px));
    r+=ns(w/vec2(43.,27.)-time*.12)*(1.-smoothstep(7.,24.,px));
    r+=ns(w/vec2(420.,260.)+time*.01)*.6*(1.-smoothstep(70.,220.,px));
    float fr=pow(1.-max(-v.y,0.),5.); vec3 ref=sky(normalize(vec3(v.x,-v.y+.06+r*.12,v.z)));
    vec3 c=mix(sea*(1.+r*.34),ref,clamp(fr*.75+r*fr*.5,0.,.85));
    float haze=1.-exp(-d/max(38000.,cam.y*7.)); c=mix(c,mix(sky(vec3(v.x,.001,v.z)),mix(away,glow,.12),smoothstep(.35,.95,-v.y)),haze*haze);
    vec3 chart=vec3(.055,.17,.28); chart+=vec3(.05,.08,.1)*grid(w,185200.);
    c+=vec3(.05,.07,.08)*grid(w,10000.)*smoothstep(6000.,16000.,cam.y)*(1.-map)*lines;
    c=mix(c,chart,map); gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
  }` }));
sea.renderOrder = -10; sea.frustumCulled = false; scene.add(sea);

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
  if (s.type === 'heavy cruiser') parts.push(box(b * .8, .6, L * .3, 0, h + .4, L * .32, '#7d6a4c')); // floatplane deck aft
  return parts;
}
const solid = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
const wakeMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide });
function wake(s) {
  const p = [], c = [], n = 14, L = s.len * 5, col = [.72, .82, .88];
  const row = i => { const k = i / n, w = s.beam * (.42 + k * 1.5); return [w, s.len * .42 + k * L, .5 * (1 - k) ** 1.6]; };
  for (let i = 0; i < n; i++) { const [a, z, o] = row(i), [b, y, q] = row(i + 1);
    for (const [X, Z, O] of [[-a, z, o], [a, z, o], [-b, y, q], [a, z, o], [b, y, q], [-b, y, q]]) { p.push(X, 0, Z); c.push(...col, O); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 4));
  const m = new THREE.Mesh(g, wakeMat); m.position.y = .2; m.renderOrder = -5; return m;
}
const shipMesh = new Map(), deckLights = [];
for (const s of ships) {
  const g = new THREE.Group(); g.add(new THREE.Mesh(mergeGeometries(s.deck ? carrier(s) : warship(s)), solid), wake(s));
  if (s.deck) { // white along the centre and edges, red at the stern
    const [dl, dw, dh] = s.deck, p = [], c = [];
    for (let i = 0; i <= 22; i++) for (const x of [-.48, 0, .48]) { p.push(x * dw, dh + .5, (i / 22 - .5) * dl * .97); c.push(1, .95, .8); }
    for (let i = 0; i <= 8; i++) { p.push((i / 8 - .5) * dw, dh + .3, dl / 2 + .4); c.push(1, .12, .08); }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); q.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    const L = LAUNCHES.find(l => l.ship === s.id), pts = new THREE.Points(q, new THREE.PointsMaterial({ size: .7, vertexColors: true, transparent: true, depthWrite: false }));
    pts.userData = { on: at(4, 22), off: L.t + LAUNCH_SPAN + 60 }; deckLights.push(pts); g.add(pts);
  }
  scene.add(g); shipMesh.set(s, g);
}

function plane(type) {
  const { len: L, span: W } = TYPES[type], r = L * .07, body = { zero: '#b9bfba', val: '#a9aa98', kate: '#3f5a43', jake: '#48604a', dave: '#8f988f' }[type];
  const parts = [paint(new THREE.CylinderGeometry(r * .35, r, L * .7, 10).rotateX(Math.PI / 2).translate(0, 0, L * .15), body),
    paint(new THREE.CylinderGeometry(r, r * 1.05, L * .3, 10).rotateX(Math.PI / 2).translate(0, 0, -L * .33), '#2c3033')];
  const chord = L * .22, wing = new THREE.Shape(); // tapered wing seen from above
  wing.moveTo(-W / 2, -chord * .2); wing.lineTo(0, -chord * .55); wing.lineTo(W / 2, -chord * .2); wing.lineTo(W / 2, chord * .25); wing.lineTo(0, chord * .5); wing.lineTo(-W / 2, chord * .25);
  parts.push(paint(new THREE.ExtrudeGeometry(wing, { depth: .18, bevelEnabled: false }).rotateX(Math.PI / 2).translate(0, -r * .4, -L * .13), body));
  parts.push(box(W * .36, .12, L * .11, 0, r * .3, L * .44, body), box(.14, L * .15, L * .13, 0, L * .08, L * .43, body));
  parts.push(box(r * .9, r * .8, L * (type === 'zero' ? .2 : .36), 0, r * .9, -L * .02, '#26343d'));
  for (const x of [-.37, .37]) parts.push(disc(chord * .3, x * W, -r * .4 + .03, -L * .13, RED), paint(new THREE.CircleGeometry(chord * .3, 20).rotateX(Math.PI / 2).translate(x * W, -r * .4 - .22, -L * .13), RED));
  if (type === 'jake') for (const x of [-1.6, 1.6]) parts.push(box(.7, .8, L * .72, x, -2, -L * .1, DARK), box(.15, 1.6, 1.2, x, -1, -L * .1, DARK));
  else if (type === 'dave') parts.push(box(1, .9, L * .85, 0, -2, -L * .1, DARK), box(.2, 1.6, 1.4, 0, -1, -L * .1, DARK), box(W * .9, .15, chord * .8, 0, 1.6, -L * .16, body));
  else if (type === 'val') for (const x of [-1.8, 1.8]) parts.push(box(.35, 1.3, .9, x, -1, -L * .15, DARK));
  if (type === 'kate') parts.push(paint(new THREE.CylinderGeometry(.24, .24, 2.8, 8).rotateX(Math.PI / 2).translate(0, -r - .3, -L * .1), DARK));
  return mergeGeometries(parts);
}
const fleetOf = {};
for (const type of Object.keys(TYPES)) {
  const list = planes.filter(p => p.type === type), m = new THREE.InstancedMesh(plane(type), solid, list.length);
  m.frustumCulled = false; scene.add(m); fleetOf[type] = { list, m };
}

const P = {}, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), V = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1);
export function update(t, camera, dist, sec, chart = true) { // chart: grid lines, and the flat map from high up
  const h = sunHeight(t); look(h);
  const b = SUN_BEARING * Math.PI / 180, a = h * Math.PI / 180;
  sunDir.set(Math.sin(b) * Math.cos(a), Math.sin(a), -Math.cos(b) * Math.cos(a)); U.disc.value = clamp((h + 1.2) / .8, 0, 1) * 1.5;
  U.cam.value.copy(camera.position); U.time.value = sec % 5000; U.lines.value = chart ? 1 : 0; U.map.value = !chart ? 0 : THREE.MathUtils.smoothstep(Math.log10(Math.max(1, camera.position.y)), 4.75, 5.25);
  sea.position.set(camera.position.x, 0, camera.position.z); dome.position.copy(camera.position);
  hemi.intensity = now.light * 1.25; sun.intensity = now.sun; sun.color.copy(now.tint);
  sun.position.copy(camera.position).add(V.set(sunDir.x, Math.max(sunDir.y, .16), sunDir.z).multiplyScalar(1000)); sun.target.position.copy(camera.position);
  sun.target.updateMatrixWorld();
  const near = dist < 90000;
  for (const [s, g] of shipMesh) { g.visible = near; if (near) { pose(s, t, P); g.position.set(P.x, 0, P.z); g.rotation.y = -P.heading; } }
  for (const l of deckLights) { l.visible = near && t > l.userData.on && t < l.userData.off; }
  for (const { list, m } of Object.values(fleetOf)) { m.visible = near; if (!near) continue;
    list.forEach((p, i) => { pose(p, t, P); E.set(P.pitch, -P.heading, -P.bank); M.compose(V.set(P.x, P.y + 1.6, P.z), Q.setFromEuler(E), ONE); m.setMatrixAt(i, M); });
    m.instanceMatrix.needsUpdate = true; }
}
