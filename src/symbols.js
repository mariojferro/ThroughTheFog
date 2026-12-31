// Unit symbols and names, drawn over the 3D view. Up close you see the real thing, with its name.
// Once the ships are too small to make out, symbols take over; from high up the whole fleet becomes one.
//
// The symbols follow the modern military standard (NATO APP-6, US MIL-STD-2525): shapes, letters and
// colours checked against the open-source milsymbol library. A diamond is a hostile ship, an arch
// a hostile aircraft, a circle a friendly ship. A dashed frame is a position that isn't confirmed.
// The standard dates from decades after 1942, and "hostile" is the American point of view.
import * as THREE from 'three';
import { ships, units, places, planes, pose, airborne, fleet } from './sim.js';
import { DEPART } from './data.js';

const JP = 'rgb(255,128,128)', US = 'rgb(128,224,255)', INK = '#000', IVORY = '#f6f0df';
const canvas = document.getElementById('symbols'), g = canvas.getContext('2d');
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), v = new THREE.Vector3(), q = new THREE.Vector3(), P = {};
export let hits = []; // what can be tapped, in screen pixels
let W, H, dpr;
export function resize(w, h, r) { W = w; H = h; dpr = r; canvas.width = w * r; canvas.height = h * r; }

function project(camera, x, y, z, out) {
  v.set(x, y, z).applyMatrix4(camera.matrixWorldInverse); const depth = -v.z; if (depth < .1) return null;
  v.applyMatrix4(camera.projectionMatrix); out.x = (v.x + 1) * W / 2; out.y = (1 - v.y) * H / 2; out.depth = depth; return out;
}

// Icons, on the standard's 200-unit square centred on 100, 100. Anything else is a letter code.
const TASK = new Path2D('m 110,80 15,15 0,25 M 90,80 75,95 l 0,25');
const ICON = {
  CV() { g.fill(new Path2D('m 80,100 20,20 20,-20 -20,0 0,-20 -20,0 z')); },
  TF() { g.lineWidth = 4; g.stroke(TASK); letters('TF', 30, 110); },
  BASE() { g.lineWidth = 4; g.stroke(new Path2D('M80,70 l40,0 M80,80 l25,-25 M100,80 l0,40 M81,90.5 l38,19 M81,109.5 l38,-19')); g.beginPath(); g.arc(100, 100, 20, 0, 7); g.stroke(); },
};
const letters = (s, size = 42, y = 101) => { g.font = `bold ${size}px Arial,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, 100, y); };
const FRAME = { sea: new Path2D('M100,28 L172,100 100,172 28,100 Z'), air: new Path2D('M45,150 L45,70 100,20 155,70 155,150'),
  us: new Path2D('M160,100 a60,60 0 1 1 -120,0 a60,60 0 1 1 120,0 Z'), land: new Path2D('M25,50 l150,0 0,100 -150,0 Z') };
const CODE = { carrier: 'CV', battleship: 'BB', 'heavy cruiser': 'CC', 'light cruiser': 'CC', destroyer: 'DD' };

const taken = [];
const free = (x, y, w, h) => !taken.some(b => x < b[0] + b[2] && x + w > b[0] && y < b[1] + b[3] && y + h > b[1]);

function symbol(s, a, sel) { // s: {x,y,code,frame,dir,big,faint}
  const k = s.big ? .34 : .25; g.globalAlpha = a;
  if (s.dir) { g.strokeStyle = IVORY; g.lineWidth = 2; g.beginPath(); g.moveTo(s.x, s.y); g.lineTo(s.x + s.dir[0] * 134 * k, s.y + s.dir[1] * 134 * k); g.stroke(); }
  g.save(); g.translate(s.x - 100 * k, s.y - 100 * k); g.scale(k, k); const f = FRAME[s.frame];
  if (sel) { g.strokeStyle = '#ffd84d'; g.lineWidth = 30; g.stroke(f); }
  g.fillStyle = s.side === 'us' ? US : JP; g.fill(f); g.strokeStyle = INK; g.lineWidth = 7;
  if (s.faint) { g.strokeStyle = '#fff'; g.stroke(f); g.strokeStyle = INK; g.setLineDash([16, 12]); } g.stroke(f); g.setLineDash([]);
  g.fillStyle = g.strokeStyle = INK; ICON[s.code] ? ICON[s.code]() : letters(s.code);
  if (s.frame === 'land') g.fillRect(85, 38, 30, 10);
  g.restore(); g.globalAlpha = 1;
}
function text(s, y, a, sel, small) {
  g.textAlign = 'center'; g.textBaseline = 'top';
  g.font = `600 ${small ? 14 : 15}px "Barlow Semi Condensed","Arial Narrow",sans-serif`;
  const w = Math.max(g.measureText(s.name).width, s.sub ? g.measureText(s.sub).width : 0) + 6, h = s.sub ? 34 : 18;
  if (!sel && !s.big && s.o?.kind !== 'place' && !free(s.x - w / 2, y, w, h)) return; taken.push([s.x - w / 2, y, w, h]);
  g.globalAlpha = a; g.lineWidth = 3.5; g.lineJoin = 'round'; g.strokeStyle = 'rgba(6,18,32,.8)'; g.fillStyle = sel ? '#ffd84d' : IVORY;
  g.strokeText(s.name, s.x, y); g.fillText(s.name, s.x, y);
  if (s.sub) { g.font = `500 13px "Barlow Semi Condensed","Arial Narrow",sans-serif`; g.strokeText(s.sub, s.x, y + 17); g.fillStyle = IVORY; g.fillText(s.sub, s.x, y + 17); }
  g.globalAlpha = 1;
}

// How long the nearest carrier-sized ship would look, in screen pixels. Decides between names and symbols.
export function sizeOnScreen(t, camera) {
  let d = Infinity; for (const s of ships) { pose(s, t, P); d = Math.min(d, Math.hypot(P.x - camera.position.x, camera.position.y, P.z - camera.position.z)); }
  return 260 * H / 2 / Math.tan(camera.fov * Math.PI / 360) / d;
}

// map: 0 up close, 1 when far enough out to be a map. names, symbols: how strongly to show each on the map.
// near: how strongly to show names up close. words: [x, y, w, h] kept clear for the subtitles.
export function draw(t, camera, selected, { map, names, symbols, near: nearNames, hide, words, bare }) {
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H); hits = []; taken.length = 0; if (bare) return;
  const focal = H / 2 / Math.tan(camera.fov * Math.PI / 360), list = [], a = {}, b = {};
  const add = (o, len, extra) => {
    pose(o, t, P); const s = project(camera, P.x, P.y, P.z, a); if (!s || s.x < -80 || s.x > W + 80 || s.y < -80 || s.y > H + 80) return;
    const px = len * focal / s.depth, r = { o, x: s.x, y: s.y, depth: s.depth, px, ...extra };
    const reach = s.depth * .05, e = project(camera, P.x + Math.sin(P.heading) * reach, P.y, P.z - Math.cos(P.heading) * reach, b);
    if (e) { const dx = e.x - r.x, dy = e.y - r.y, m = Math.hypot(dx, dy); if (m > 4) r.dir = [dx / m, dy / m]; }
    list.push(r); return r;
  };
  // Is the fleet small enough on screen to become one symbol?
  const f = fleet(t); q.set(f[0] + 1000, 0, -f[1] - 5000);
  const fleetPx = 15000 * focal / camera.position.distanceTo(q), merge = clamp((100 - fleetPx) / 35, 0, 1);
  if (merge < 1) {
    for (const s of ships) add(s, s.len, { code: CODE[s.type], frame: 'sea', name: s.name, sub: s.invented ? 'position invented' : '', faint: s.invented, rank: s.type === 'carrier' ? 0 : s.type === 'destroyer' ? 4 : 2, alpha: 1 - merge });
    for (const u of units) {
      if (!u.planes.some(p => airborne(p, t))) continue;
      if (t > DEPART + 90 && !u.patrol && !u.scout && u.search == null && fleetPx < 260) continue; // shown as one strike, below
      const n = u.planes.filter(p => airborne(p, t)).length;
      add(u, 13, { code: u.id.endsWith('-a-u') ? 'S' : u.scout || u.search != null ? 'R' : u.type === 'zero' ? 'F' : 'B', frame: 'air', name: u.name, sub: n > 1 ? `${n} aircraft` : '', rank: 3, alpha: 1 - merge });
    }
  }
  if (merge > 0) { const p = project(camera, q.x, 0, q.z, a); if (p) list.push({ o: ships[0], x: p.x, y: p.y, depth: p.depth, px: 0, big: true, code: 'TF', frame: 'sea', name: 'Japanese carrier force', sub: '4 carriers, 16 escorts', rank: 0, alpha: merge }); }
  if (t > DEPART + 90 && fleetPx < 260) { const r = add(units.find(u => u.id === 'hiryu-b'), 0, { big: true, code: 'B', frame: 'air', name: 'Midway strike', sub: '108 aircraft', rank: 1, alpha: 1 }); }
  for (const p of places) if (p.id !== hide) add(p, 0, { side: 'us', code: p.id === 'us' ? 'TF' : 'BASE', frame: p.id === 'us' ? 'us' : 'land', name: p.name, sub: p.note, rank: 1, alpha: clamp((1.6 - fleetPx / 60), 0, 1), dir0: 1 });

  list.sort((x, y) => (y.big ? 1 : 0) - (x.big ? 1 : 0) || (x.o === selected ? -1 : y.o === selected ? 1 : 0) || x.rank - y.rank || x.depth - y.depth);
  const drawn = []; if (words) taken.push(words); taken.push([0, 0, 230, 62], [W - 300, 0, 300, 42]); // and the corners
  for (const s of list) {
    if (s.o.kind === 'place') s.dir = null;
    if (words && s.o.kind !== 'place' && !s.big && !free(s.x - 17, s.y - 14, 34, 28)) continue;
    const sel = s.o === selected || (selected?.unit && s.o === selected.unit), fade = map * s.alpha;
    if (s.o.kind === 'unit' && s.px > 9) { continue; }
    if (fade > .02) {
      if (s.rank > 1 && !sel && drawn.some(d => Math.abs(d.x - s.x) < (s.rank === 4 ? 48 : 30) && Math.abs(d.y - s.y) < (s.rank === 4 ? 36 : 22))) continue; // don't pile up
      drawn.push(s);
    } else if (s.alpha < .05 || (s.o.kind === 'place' && s.alpha < .05)) continue;
    s.fade = fade; s.sel = sel; hits.push({ o: s.o, x: s.x, y: s.y, r: Math.max(24, Math.min(s.px / 2, 160)) });
  }
  if (symbols > .02) { for (const s of drawn.slice().reverse()) symbol(s, s.fade * symbols, s.sel); for (const s of drawn) taken.push([s.x - 17, s.y - 14, 34, 28]); }
  else if (names > .02) for (const s of drawn) { g.globalAlpha = s.fade * names; g.fillStyle = s.side === 'us' ? US : JP; g.beginPath(); g.arc(s.x, s.y, s.big ? 4 : 2.5, 0, 7); g.fill(); g.globalAlpha = 1; }
  for (const s of list) { if (s.fade === undefined) continue;
    // Up close, name only what can be seen: ships from about 4 pixels long, planes from about 2.
    const close = map < .5, a = close ? s.alpha * nearNames * (1 - 2 * map) * (s.o.kind === 'place' ? 0 : clamp((s.px - (s.o.kind === 'unit' ? 1.3 : 3)) / 1.2, 0, 1)) : s.fade * names * (2 * map - 1);
    if (a > .02) text(s, s.y + (close ? Math.min(s.px * .14, 48) + 10 : symbols > .02 ? s.big ? 28 : 20 : 8), a, s.sel, close); }
  // Name the plane being followed, and any named airman's plane close by.
  if (nearNames > .02 && map < .5) for (const p of planes) { if (p !== selected && !p.person) continue; if (p !== selected && (!airborne(p, t) || p.scout)) continue;
    pose(p, t, P); const s = project(camera, P.x, P.y, P.z, a); if (!s) continue; const px = p.len * focal / s.depth; if (px < 9) continue;
    text({ x: s.x, y: s.y, name: p.name }, s.y + px * .28 + 10, nearNames * (1 - 2 * map), p === selected, true); }
  for (const p of planes) { pose(p, t, P); const s = project(camera, P.x, P.y, P.z, a); if (s && p.len * focal / s.depth > 9) hits.push({ o: p, x: s.x, y: s.y, r: Math.max(16, p.len * focal / s.depth / 2), top: 1 }); }
}
export function hitAt(x, y) {
  let best = null, score = 1;
  for (const h of hits) { const d = Math.hypot(h.x - x, h.y - y) / h.r - (h.top ? .3 : 0); if (d < score) { score = d; best = h.o; } }
  return best?.kind === 'unit' ? best.planes[0] : best;
}
