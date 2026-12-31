// Unit symbols and names, drawn over the 3D view. Up close you see the real thing, with its name.
// Once the ships are too small to make out, symbols take over; from high up the whole fleet becomes one.
//
// The symbols copy US Navy printed charts of the war years. Nobody laid down one official set then,
// so this puts together what those charts did:
// - Ships are solid hulls pointing along their course, larger for larger types, name beside them
//   (Java Sea chart, ONI combat narrative, 1943). Carriers are blunter, as on the Midway action
//   chart in Nagumo's report (US Navy, 1947).
// - A whole force is a broad hatched arrow along its course (same Midway chart).
// - Aircraft are small plane shapes seen from above (Santa Cruz chart, 1943); submarines are
//   solid circles (Eastern Solomons chart, 1943).
// - Red for the enemy, blue for our own side: US Army manual FM 21-30, 1941. That is the American view.
// Ours: the pale outline, so they show on a dark sea, and a dashed outline for an invented position.
import * as THREE from 'three';
import { ships, units, places, planes, pose, airborne, fleet } from './sim.js';
import { DEPART } from './data.js';

const JP = '#d22a2a', US = '#2f7fd6', IVORY = '#f6f0df';
const canvas = document.getElementById('symbols'), g = canvas.getContext('2d');
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), v = new THREE.Vector3(), q = new THREE.Vector3(), P = {};
export let hits = []; // what can be tapped, in screen pixels
let W, H, dpr;
export function resize(w, h, r) { W = w; H = h; dpr = r; canvas.width = w * r; canvas.height = h * r; }

function project(camera, x, y, z, out) {
  v.set(x, y, z).applyMatrix4(camera.matrixWorldInverse); const depth = -v.z; if (depth < .1) return null;
  v.applyMatrix4(camera.projectionMatrix); out.x = (v.x + 1) * W / 2; out.y = (1 - v.y) * H / 2; out.depth = depth; return out;
}

// Shapes in screen pixels, pointing right. Hulls: flat stern, widest aft, tapering to the bow.
const hull = (l, w) => new Path2D(`M${-l / 2},${-w * .36} L${-l * .12},${-w / 2} Q${l * .28},${-w * .42} ${l / 2},0 Q${l * .28},${w * .42} ${-l * .12},${w / 2} L${-l / 2},${w * .36} Z`);
const SHAPE = {
  carrier: new Path2D('M-16,-6.5 L6,-6.5 Q12,-5 17,0 Q12,5 6,6.5 L-16,6.5 Z'),
  battleship: hull(32, 11), 'heavy cruiser': hull(26, 8.5), 'light cruiser': hull(22, 7.5), destroyer: hull(17, 6),
  force: new Path2D('M-22,-9 L4,-9 L4,-16 L24,0 L4,16 L4,9 L-22,9 Z'),
  plane: new Path2D('M11,0 Q10,-1.8 7,-1.8 L4.6,-1.8 L1.5,-12 L-2,-12 L-1.6,-1.6 L-7,-1.1 L-8.5,-4.6 L-10.6,-4.6 L-10,0 L-10.6,4.6 L-8.5,4.6 L-7,1.1 L-1.6,1.6 L-2,12 L1.5,12 L4.6,1.8 L7,1.8 Q10,1.8 11,0 Z'),
  sub: new Path2D('M6,0 A6,6 0 1 1 -6,0 A6,6 0 1 1 6,0 Z'),
  island: new Path2D('M-9,1 Q-7,-4 -1,-2 Q1,1 -2,4 Q-8,5 -9,1 Z M3,-1 Q6,-5 10,-2 Q10,2 6,2 Q3,2 3,-1 Z'),
};

const taken = [];
const free = (x, y, w, h) => !taken.some(b => x < b[0] + b[2] && x + w > b[0] && y < b[1] + b[3] && y + h > b[1]);

function symbol(s, a, sel) { // s: {x,y,shape,side,dir,big,faint}
  const f = SHAPE[s.shape], c = s.side === 'us' ? US : JP;
  g.save(); g.globalAlpha = a; g.translate(s.x, s.y); g.lineJoin = 'round';
  if (s.dir && s.shape !== 'sub' && s.shape !== 'island') g.rotate(Math.atan2(s.dir[1], s.dir[0]));
  if (s.big && s.shape === 'plane') g.scale(1.6, 1.6); if (s.shape === 'island') g.scale(1.5, 1.5);
  if (sel) { g.strokeStyle = '#ffd84d'; g.lineWidth = 7; g.stroke(f); }
  g.fillStyle = c; if (s.faint) g.globalAlpha = a * .55;
  if (s.shape === 'force') { // hatched, as on the charts
    g.globalAlpha = a * .45; g.fill(f); g.globalAlpha = a; g.save(); g.clip(f); g.strokeStyle = c; g.lineWidth = 3; g.beginPath(); for (let x = -44; x < 44; x += 6) { g.moveTo(x, 18); g.lineTo(x + 18, -18); } g.stroke(); g.restore();
  } else g.fill(f);
  g.globalAlpha = a; g.strokeStyle = IVORY; g.lineWidth = s.big && s.shape === 'plane' ? .9 : 1.4; if (s.faint) g.setLineDash([3, 2.5]); g.stroke(f);
  g.restore();
}
function text(s, y, a, sel, small) {
  g.textAlign = 'center'; g.textBaseline = 'top';
  g.font = `600 ${small ? 14 : 15}px "Barlow Semi Condensed","Arial Narrow",sans-serif`;
  const w = Math.max(g.measureText(s.name).width, s.sub ? g.measureText(s.sub).width : 0) + 6, h = s.sub ? 34 : 18;
  if (!sel && !s.big && !(s.o?.kind === 'place' && !s.o.sub) && !free(s.x - w / 2, y, w, h)) return; taken.push([s.x - w / 2, y, w, h]);
  g.globalAlpha = a; g.lineWidth = 3.5; g.lineJoin = 'round'; g.strokeStyle = 'rgba(6,18,32,.8)'; g.fillStyle = sel ? '#ffd84d' : IVORY;
  g.strokeText(s.name, s.x, y); g.fillText(s.name, s.x, y);
  if (s.sub) { g.font = `500 13px "Barlow Semi Condensed","Arial Narrow",sans-serif`; g.strokeText(s.sub, s.x, y + 17); g.fillStyle = IVORY; g.fillText(s.sub, s.x, y + 17); }
  g.globalAlpha = 1;
}

// Names around Midway and the submarines, placed clear of the symbols: side -1 left, 1 right, 0 above.
function beside(s, a, side) {
  const x = s.x + side * (s.shape === 'island' ? 22 : 12), y = s.y - (side ? 0 : 26);
  g.textAlign = side > 0 ? 'left' : side < 0 ? 'right' : 'center'; g.textBaseline = 'middle'; g.globalAlpha = a; g.lineWidth = 3.5; g.lineJoin = 'round'; g.strokeStyle = 'rgba(6,18,32,.8)'; g.fillStyle = IVORY;
  [[s.name, 600, 15, s.sub ? -8 : 0], [s.sub ?? '', 500, 13, 8]].forEach(([w, b, px, dy]) => { g.font = `${b} ${px}px "Barlow Semi Condensed","Arial Narrow",sans-serif`; g.strokeText(w, x, y + dy); g.fillText(w, x, y + dy); });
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
    for (const s of ships) add(s, s.len, { shape: s.type, name: s.name, sub: s.invented ? 'position invented' : '', faint: s.invented, rank: s.type === 'carrier' ? 0 : s.type === 'destroyer' ? 4 : 2, alpha: 1 - merge });
    for (const u of units) {
      if (!u.planes.some(p => airborne(p, t))) continue;
      if (t > DEPART + 90 && !u.patrol && !u.scout && u.search == null && fleetPx < 260) continue; // shown as one strike, below
      const n = u.planes.filter(p => airborne(p, t)).length;
      add(u, 13, { shape: 'plane', name: u.name, sub: n > 1 ? `${n} aircraft` : '', rank: 3, alpha: 1 - merge });
    }
  }
  if (merge > 0) { const p = project(camera, q.x, 0, q.z, a); pose(ships[0], t, P); const h = P.heading, e = p && project(camera, q.x + Math.sin(h) * p.depth * .05, 0, q.z - Math.cos(h) * p.depth * .05, b);
    if (p) list.push({ dir: e && [e.x - p.x, e.y - p.y], o: ships[0], x: p.x, y: p.y, depth: p.depth, px: 0, big: true, shape: 'force', name: 'Japanese carrier force', sub: '4 carriers, 16 escorts', rank: 0, alpha: merge }); }
  if (t > DEPART + 90 && fleetPx < 260) { const r = add(units.find(u => u.id === 'hiryu-b'), 0, { big: true, shape: 'plane', name: 'Midway strike', sub: '108 aircraft', rank: 1, alpha: 1 }), f = list.find(s => s.shape === 'force');
    if (r && f && Math.hypot(r.x - f.x, r.y - f.y) < 60) list.pop(); } // still too close to the fleet to tell apart
  for (const p of places) if (!hide?.includes(p.sub ? 'subs' : p.id)) add(p, 0, { side: p.sub ? 'jp' : 'us', shape: p.sub ? 'sub' : p.id === 'us' ? 'force' : 'island', faint: p.invented, name: p.unnamed ? '' : p.name, sub: p.unnamed ? '' : p.note, rank: 1, alpha: clamp((1.6 - fleetPx / 60), 0, 1), dir0: 1 });

  list.sort((x, y) => (y.big ? 1 : 0) - (x.big ? 1 : 0) || (x.o === selected ? -1 : y.o === selected ? 1 : 0) || x.rank - y.rank || x.depth - y.depth);
  const drawn = []; if (words) taken.push(words); taken.push([0, 0, 230, 62], [W - 300, 0, 300, 42]); // and the corners
  for (const s of list) {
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
    if (s.o.sub || s.shape === 'island') { if (a > .02 && s.name) beside(s, a, s.o.sub ? s.o.invented ? -1 : 0 : 1); continue; }
    if (a > .02) text(s, s.y + (close ? Math.min(s.px * .14, 48) + 10 : symbols > .02 ? s.shape === 'force' ? 26 : s.big ? 20 : 15 : 8), a, s.sel, close); }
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
