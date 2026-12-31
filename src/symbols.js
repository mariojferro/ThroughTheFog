// Unit symbols and names, drawn over the 3D view. Up close you see the real thing.
// As it shrinks its symbol fades in; from high up the whole fleet becomes one symbol.
import * as THREE from 'three';
import { ships, units, places, planes, pose, airborne, fleet } from './sim.js';
import { DEPART } from './data.js';

const JP = '#c4161c', US = '#1f5fa8', IVORY = '#f6f0df';
const canvas = document.getElementById('symbols'), g = canvas.getContext('2d');
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), v = new THREE.Vector3(), q = new THREE.Vector3(), P = {};
export let hits = []; // what can be tapped, in screen pixels
let W, H, dpr, K = 1; // K: overall strength, 0 to 1
export function resize(w, h, r) { W = w; H = h; dpr = r; canvas.width = w * r; canvas.height = h * r; }

function project(camera, x, y, z, out) {
  v.set(x, y, z).applyMatrix4(camera.matrixWorldInverse); const depth = -v.z; if (depth < .1) return null;
  v.applyMatrix4(camera.projectionMatrix); out.x = (v.x + 1) * W / 2; out.y = (1 - v.y) * H / 2; out.depth = depth; return out;
}

const GLYPH = {
  carrier() { g.fillRect(-11, -1.5, 22, 3); g.fillRect(2, -5.5, 4, 4.5); hull(9, 4.5); },
  battleship() { hull(11, 5); g.fillRect(-3, -6, 6, 6.5); g.fillRect(-9, -2.5, 4.5, 3); g.fillRect(4.5, -2.5, 4.5, 3); },
  'heavy cruiser'() { hull(10, 4); g.fillRect(-2, -5, 4, 5.5); g.fillRect(-8, -2, 3.5, 2.5); },
  'light cruiser'() { hull(9, 3.5); g.fillRect(-1.5, -4.5, 3, 5); },
  destroyer() { hull(7, 3); g.fillRect(-1, -3, 2, 4); },
  plane() { g.beginPath(); g.moveTo(0, -7); g.lineTo(1.4, -3); g.lineTo(9.5, 0); g.lineTo(9.5, 2); g.lineTo(1.3, 1.4); g.lineTo(1, 5); g.lineTo(3.6, 6.6); g.lineTo(3.6, 7.6);
    g.lineTo(-3.6, 7.6); g.lineTo(-3.6, 6.6); g.lineTo(-1, 5); g.lineTo(-1.3, 1.4); g.lineTo(-9.5, 2); g.lineTo(-9.5, 0); g.lineTo(-1.4, -3); g.fill(); },
  bomb() { GLYPH.plane(); g.beginPath(); g.arc(-10, -5.5, 2, 0, 7); g.arc(10, -5.5, 2, 0, 7); g.fill(); },
  island() { g.beginPath(); g.ellipse(-4, 1, 6, 3.5, -.3, 0, 7); g.ellipse(6, -1, 4, 2.8, .4, 0, 7); g.fill(); },
};
function hull(w, h) { g.beginPath(); g.moveTo(-w, 1.5); g.lineTo(w + 2, 1.5); g.lineTo(w - 1, 1.5 + h); g.lineTo(-w + 1.5, 1.5 + h); g.fill(); }

const taken = [];
const free = (x, y, w, h) => !taken.some(b => x < b[0] + b[2] && x + w > b[0] && y < b[1] + b[3] && y + h > b[1]);

function symbol(s, a, sel) { // s: {x,y,glyph,side,name,sub,dir,big}
  const k = s.big ? 1.35 : 1, w = 34 * k, h = 24 * k;
  a *= K; g.globalAlpha = a; const col = s.side === 'us' ? US : JP;
  if (s.dir) { g.strokeStyle = IVORY; g.lineWidth = 2; g.beginPath(); g.moveTo(s.x, s.y); g.lineTo(s.x + s.dir[0] * 32 * k, s.y + s.dir[1] * 32 * k); g.stroke(); }
  g.fillStyle = col; g.strokeStyle = sel ? '#ffd84d' : IVORY; g.lineWidth = sel ? 3 : 1.5;
  g.beginPath(); if (s.side === 'us') g.roundRect(s.x - w / 2, s.y - h / 2, w, h, h / 2); else if (s.air) { g.moveTo(s.x - w / 2, s.y + h / 2); g.lineTo(s.x - w / 2, s.y - h * .1); g.lineTo(s.x, s.y - h * .72); g.lineTo(s.x + w / 2, s.y - h * .1); g.lineTo(s.x + w / 2, s.y + h / 2); g.closePath(); } else g.rect(s.x - w / 2, s.y - h / 2, w, h);
  if (s.faint) { g.globalAlpha = a * .5; g.setLineDash([4, 3]); } g.fill(); g.globalAlpha = a; g.stroke(); g.setLineDash([]);
  g.save(); g.translate(s.x, s.y + (s.air ? 1 : 0)); g.scale(k * (s.air ? .85 : 1), k * (s.air ? .85 : 1)); g.fillStyle = IVORY; GLYPH[s.glyph](); g.restore();
  g.globalAlpha = 1;
}
function text(s, y, a, sel, small) {
  g.textAlign = 'center'; g.textBaseline = 'top';
  g.font = `600 ${small ? 14 : 15}px "Barlow Semi Condensed","Arial Narrow",sans-serif`;
  const w = Math.max(g.measureText(s.name).width, s.sub ? g.measureText(s.sub).width : 0) + 6, h = s.sub ? 34 : 18;
  if (!sel && !s.big && s.o?.kind !== 'place' && !free(s.x - w / 2, y, w, h)) return; taken.push([s.x - w / 2, y, w, h]);
  g.globalAlpha = a * K; g.lineWidth = 3.5; g.lineJoin = 'round'; g.strokeStyle = 'rgba(6,18,32,.8)'; g.fillStyle = sel ? '#ffd84d' : IVORY;
  g.strokeText(s.name, s.x, y); g.fillText(s.name, s.x, y);
  if (s.sub) { g.font = `500 13px "Barlow Semi Condensed","Arial Narrow",sans-serif`; g.strokeText(s.sub, s.x, y + 17); g.fillStyle = IVORY; g.fillText(s.sub, s.x, y + 17); }
  g.globalAlpha = 1;
}
const far = m => m > 60000 ? `${Math.round(m / 1852)} nautical miles` : m > 950 ? `${(m / 1000).toFixed(1)} km` : `${Math.round(m / 10) * 10} m`;

export function draw(t, camera, selected, strength, names, bare, hide, words) { // words: [x, y, w, h] kept clear for the subtitles
  K = strength;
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
    for (const s of ships) add(s, s.len, { glyph: s.type, name: s.name, sub: s.invented ? 'position invented' : '', faint: s.invented, rank: s.type === 'carrier' ? 0 : s.type === 'destroyer' ? 4 : 2, alpha: 1 - merge });
    for (const u of units) {
      if (!u.planes.some(p => airborne(p, t))) continue;
      if (t > DEPART + 90 && !u.patrol && !u.scout && u.search == null && fleetPx < 260) continue; // shown as one strike, below
      const n = u.planes.filter(p => airborne(p, t)).length;
      add(u, 13, { air: true, glyph: u.type === 'zero' ? 'plane' : u.scout || u.search != null ? 'plane' : 'bomb', name: u.name, sub: n > 1 ? `${n} aircraft` : '', rank: 3, alpha: 1 - merge });
    }
  }
  if (merge > 0) { const p = project(camera, q.x, 0, q.z, a); if (p) list.push({ o: ships[0], x: p.x, y: p.y, depth: p.depth, px: 0, big: true, glyph: 'carrier', name: 'Japanese carrier force', sub: '4 carriers, 16 escorts', rank: 0, alpha: merge }); }
  if (t > DEPART + 90 && fleetPx < 260) { const r = add(units.find(u => u.id === 'hiryu-b'), 0, { air: true, big: true, glyph: 'bomb', name: 'Midway strike', sub: '108 aircraft', rank: 1, alpha: 1 }); }
  for (const p of places) if (p.id !== hide) add(p, 0, { side: p.id === 'us' ? 'us' : 'us', glyph: p.id === 'us' ? 'carrier' : 'island', name: p.name, sub: p.note, rank: 1, alpha: clamp((1.6 - fleetPx / 60), 0, 1), dir0: 1 });

  list.sort((x, y) => (y.big ? 1 : 0) - (x.big ? 1 : 0) || (x.o === selected ? -1 : y.o === selected ? 1 : 0) || x.rank - y.rank || x.depth - y.depth);
  const drawn = []; if (words) taken.push(words);
  for (const s of list) {
    if (s.o.kind === 'place') s.dir = null;
    if (words && s.o.kind !== 'place' && !s.big && !free(s.x - 17, s.y - 14, 34, 28)) continue;
    const sel = s.o === selected || (selected?.unit && s.o === selected.unit), fade = clamp((46 - s.px) / 24, 0, 1) * s.alpha;
    if (s.o.kind === 'unit' && s.px > 9) { continue; }
    if (fade > .02) {
      if (s.rank > 1 && !sel && drawn.some(d => Math.abs(d.x - s.x) < (s.rank === 4 ? 48 : 30) && Math.abs(d.y - s.y) < (s.rank === 4 ? 36 : 22))) continue; // don't pile up
      drawn.push(s);
    } else if (s.alpha < .05 || (s.o.kind === 'place' && s.alpha < .05)) continue;
    s.fade = fade; s.sel = sel; hits.push({ o: s.o, x: s.x, y: s.y, r: Math.max(24, Math.min(s.px / 2, 160)) });
  }
  if (K > .02) for (const s of drawn.slice().reverse()) symbol(s, s.fade, s.sel);
  for (const s of drawn) taken.push([s.x - 17, s.y - 14, 34, 28]);
  names = names && K > .02;
  if (names) for (const s of list) { if (s.fade === undefined) continue;
    const near = s.fade < .5, sub = s.sub || (s.sel || near || s.big || s.o.kind === 'place' || camera.position.y > 4000 ? '' : far(s.depth));
    text({ ...s, sub }, s.y + (near ? Math.min(s.px * .14, 48) + 12 : s.big ? 20 : 15), Math.max(s.fade, s.alpha * (near ? .85 : 0)), s.sel, near); }
  // Name the plane being followed, and any named airman's plane close by.
  if (names) for (const p of planes) { if (p !== selected && !p.person) continue; if (p !== selected && (!airborne(p, t) || p.scout)) continue;
    pose(p, t, P); const s = project(camera, P.x, P.y, P.z, a); if (!s) continue; const px = p.len * focal / s.depth; if (px < 9) continue;
    text({ x: s.x, y: s.y, name: p.name }, s.y + px * .28 + 10, 1, p === selected, true); }
  for (const p of planes) { pose(p, t, P); const s = project(camera, P.x, P.y, P.z, a); if (s && p.len * focal / s.depth > 9) hits.push({ o: p, x: s.x, y: s.y, r: Math.max(16, p.len * focal / s.depth / 2), top: 1 }); }
}
export function hitAt(x, y) {
  let best = null, score = 1;
  for (const h of hits) { const d = Math.hypot(h.x - x, h.y - y) / h.r - (h.top ? .3 : 0); if (d < score) { score = d; best = h.o; } }
  return best?.kind === 'unit' ? best.planes[0] : best;
}
