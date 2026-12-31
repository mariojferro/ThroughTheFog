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
// Ours: the pale outline, so they show on a dark sea, and a dashed outline for an estimated location.
import * as THREE from 'three';
import { ships, usShips, usMoved, units, places, routes, spot, planes, pose, airborne, fleet } from './sim.js';
import { ISLANDS } from './midway.js';
import { DEPART, NM, KNOT, LABELS, PAST, SEARCH_LEGS, LAUNCHES, GATHER_RADIUS } from './data.js';

const JP = '#d22a2a', US = '#2f7fd6', IVORY = '#f6f0df', JP_LINE = '#f0685c', US_LINE = '#6db4ff';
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

const byRank = [...planes].sort((a, b) => (a.unit.patrol ? 0 : a.index) - (b.unit.patrol ? 0 : b.index)); // leaders and the patrol first
const taken = [];
const free = (x, y, w, h) => !taken.some(b => x < b[0] + b[2] && x + w > b[0] && y < b[1] + b[3] && y + h > b[1]);

function symbol(s, a, sel) { // s: {x,y,shape,side,dir,big,faint}
  const f = SHAPE[s.shape], c = s.side === 'us' ? US : JP;
  g.save(); g.globalAlpha = a; g.translate(s.x, s.y); g.lineJoin = 'round';
  if (s.dir && s.shape !== 'sub' && s.shape !== 'island') g.rotate(Math.atan2(s.dir[1], s.dir[0]));
  if (s.big && s.shape === 'plane') g.scale(1.6, 1.6); if (s.small) g.scale(s.shape === 'plane' ? .7 : .62, s.shape === 'plane' ? .7 : .62); if (s.shape === 'island') g.scale(1.5, 1.5);
  if (sel) { g.strokeStyle = '#ffd84d'; g.lineWidth = 7; g.stroke(f); }
  g.fillStyle = c; if (s.faint) g.globalAlpha = a * .55;
  if (s.shape === 'force') { // hatched, as on the charts
    g.globalAlpha = a * .45; g.fill(f); g.globalAlpha = a; g.save(); g.clip(f); g.strokeStyle = c; g.lineWidth = 3; g.beginPath(); for (let x = -44; x < 44; x += 6) { g.moveTo(x, 18); g.lineTo(x + 18, -18); } g.stroke(); g.restore();
  } else g.fill(f);
  g.globalAlpha = a; g.strokeStyle = IVORY; g.lineWidth = s.shape === 'plane' && (s.big || s.side === 'us') ? .9 : 1.4; if (s.faint) g.setLineDash([3, 2.5]); g.stroke(f);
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

// Names on the wide map: tried on each side of the symbol until one is free and on screen, then without the
// second line, then left out. Sides: -1 left, 1 right, 0 above, 2 below, 3 below and to the left.
const room = s => s.shape === 'force' ? s.small ? 17 : 24 : s.shape === 'sub' ? 8 : s.shape === 'island' ? 17 : 20;
function tag(s, a, first) {
  const F = '"Barlow Semi Condensed","Arial Narrow",sans-serif', r = room(s) + 3, width = (x, f) => { g.font = f + F; return g.measureText(x).width; };
  const wn = width(s.name, '600 15px '), ws = s.sub ? width(s.sub, '500 13px ') : 0;
  let spot = null;
  for (const sub of s.sub ? [s.sub, ''] : ['']) {
    const w = Math.max(wn, sub ? ws : 0) + 4, h = sub ? 32 : 17;
    for (const side of [first, ...[1, -1, 2, 0, 3].filter(x => x !== first)]) {
      const x = side === 1 ? s.x + r  : side === -1 ? s.x - r - w : side === 3 ? s.x + 16 - w : s.x - w / 2, y = side === 0 ? s.y - r - h : side > 1 ? s.y + r : s.y - h / 2;
      if (x < 4 || x + w > W - 4 || y < 4 || y + h > H || !free(x, y, w, h)) continue; spot = { x, y, w, h, side, sub }; break;
    }
    if (spot) break;
  }
  if (!spot) { if (!s.sel) return; spot = { x: s.x - wn / 2, y: s.y + r, w: wn, h: 17, side: 2, sub: '' }; }
  const { x, y, w, h, side, sub } = spot; taken.push([x, y, w, h]);
  g.globalAlpha = a; g.textAlign = side === 1 ? 'left' : side === -1 ? 'right' : 'center'; g.textBaseline = 'top'; g.lineWidth = 3.5; g.lineJoin = 'round'; g.strokeStyle = 'rgba(6,18,32,.8)';
  const cx = side === 1 ? x : side === -1 ? x + w : x + w / 2;
  g.font = '600 15px ' + F; g.fillStyle = s.sel ? '#ffd84d' : IVORY; g.strokeText(s.name, cx, y); g.fillText(s.name, cx, y);
  if (sub) { g.font = '500 13px ' + F; g.fillStyle = IVORY; g.strokeText(sub, cx, y + 17); g.fillText(sub, cx, y + 17); }
  g.globalAlpha = 1;
}

// Routes on the wide map: solid where the way is known, dotted where only the ends are, dashed for what lies ahead.
function route(r, t, camera, a, k) { // k: how much of it has been drawn so far
  const f = fleet(t), o = places.find(p => p.id === r.to), end = o ? (pose(o, t, P), { e: P.x, n: -P.z }) : { e: f[0], n: f[1] }, c = r.side === 'us' ? US_LINE : JP_LINE;
  const pts = [...r.path, end], len = pts.map((p, i) => i ? Math.hypot(p.e - pts[i - 1].e, p.n - pts[i - 1].n) : 0), all = len.reduce((x, y) => x + y, 0);
  const at = (e, n) => { const p = project(camera, e, 0, -n, {}); return p; }, dates = [];
  const stroke = (seg, w, col, dash = []) => { g.beginPath(); let pen = false; for (const p of seg) { if (!p) { pen = false; continue; } pen ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y); pen = true; } g.setLineDash(dash); g.lineWidth = w; g.strokeStyle = col; g.stroke(); g.setLineDash([]); };
  g.save(); g.lineCap = g.lineJoin = 'round'; g.globalAlpha = a;
  let left = all * k; const seg = [at(pts[0].e, pts[0].n)], fog = [];
  const along = (i, u) => at(pts[i].e + (pts[i + 1].e - pts[i].e) * u, pts[i].n + (pts[i + 1].n - pts[i].n) * u);
  if (pts[0].date) dates.push([seg[0], pts[0].date]);
  for (let i = 1; i < pts.length && left > 0; i++) {
    const u = Math.min(1, left / len[i]); left -= len[i]; seg.push(along(i - 1, u));
    if (r.fog) { const lo = Math.max(r.fog[0], i - 1), hi = Math.min(r.fog[1], i - 1 + u); if (hi > lo) fog.push(along(i - 1, lo - i + 1), along(i - 1, hi - i + 1)); }
    if (u === 1 && pts[i].date) dates.push([seg[i], pts[i].date]);
  }
  if (fog.length) { g.globalAlpha = a * .3; stroke(fog, 15, '#fff'); g.globalAlpha = a * .3; stroke(fog, 8, '#fff'); g.globalAlpha = a; }
  stroke(seg, 4, 'rgba(6,18,32,.55)', r.loose ? [.1, 7] : []); stroke(seg, 2.2, c, r.loose ? [.1, 7] : []);
  if (r.ahead && k >= 1) {
    const [b, m] = r.ahead, h = b * Math.PI / 180, p = at(end.e, end.n), q = at(end.e + Math.sin(h) * m * NM, end.n + Math.cos(h) * m * NM);
    if (p && q && Math.hypot(q.x - p.x, q.y - p.y) > 42) { stroke([p, q], 2.2, c, [7, 6]); const w = Math.atan2(q.y - p.y, q.x - p.x); stroke([{ x: q.x - 9 * Math.cos(w - .5), y: q.y - 9 * Math.sin(w - .5) }, q, { x: q.x - 9 * Math.cos(w + .5), y: q.y - 9 * Math.sin(w + .5) }], 2.2, c); }
  }
  for (const [p] of dates) if (p) { g.beginPath(); g.arc(p.x, p.y, 3.2, 0, 7); g.fillStyle = IVORY; g.fill(); g.lineWidth = 1.6; g.strokeStyle = c; g.stroke(); }
  g.restore();
  return fog.length > 2 && fog[2] ? [...dates, [fog[2], 'thick fog', 1]] : dates;
}
function small(s, x, y, a, size = 13, col = IVORY) { // a date or a place name, only where there is room
  g.font = `500 ${size}px "Barlow Semi Condensed","Arial Narrow",sans-serif`; const w = g.measureText(s).width + 6; if (!free(x - w / 2, y - 8, w, 16)) return; taken.push([x - w / 2, y - 8, w, 16]);
  g.globalAlpha = a; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 3; g.lineJoin = 'round'; g.strokeStyle = 'rgba(6,18,32,.8)'; g.strokeText(s, x, y); g.fillStyle = col; g.fillText(s, x, y); g.globalAlpha = 1;
}

// The planned search: each plane's line dashed, solid as far as it has flown (at 120 knots, inferred).
function searchPlan(t, camera, a) {
  g.save(); g.globalAlpha = a; g.lineCap = 'round';
  const line = (pts, w, col, dash) => { const q = pts.map(([e, n]) => project(camera, e, 0, -n, {})); if (q.some(p => !p)) return; g.beginPath(); q.forEach((p, i) => i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)); g.setLineDash(dash); g.lineWidth = w; g.strokeStyle = col; g.stroke(); g.setLineDash([]); };
  for (const p of planes) { const b = p.search ?? p.unit?.search; if (b == null) continue;
    const f = fleet(p.launch), [out, left] = SEARCH_LEGS[p.id] ?? SEARCH_LEGS.plan, h = b * Math.PI / 180, s = [f[0], f[1]], go = (d, h, q) => [q[0] + Math.sin(h) * d * NM, q[1] + Math.cos(h) * d * NM], turn = go(out, h, s);
    line([s, turn, go(left, h - Math.PI / 2, turn)], 1.8, JP_LINE, [5, 6]); if (t > p.launch) line([s, go(Math.min(out, (t - p.launch) * 120 * KNOT / NM), h, s)], 3.2, JP_LINE, []); }
  g.restore();
}

// How long the nearest carrier-sized ship would look, in screen pixels. Decides between names and symbols.
export function sizeOnScreen(t, camera) {
  let d = Infinity; for (const s of [...ships, ...usShips]) { pose(s, t, P); d = Math.min(d, Math.hypot(P.x - camera.position.x, camera.position.y, P.z - camera.position.z)); }
  const m = places.find(p => p.id === 'midway'); d = Math.min(d, Math.hypot(m.e - camera.position.x, camera.position.y, m.n + camera.position.z) / 4); // the islands can be made out from farther away
  return 260 * H / 2 / Math.tan(camera.fov * Math.PI / 360) / d;
}

// map: 0 up close, 1 when far enough out to be a map. names, symbols: how strongly to show each on the map.
// near: how strongly to show names up close. words: [x, y, w, h] kept clear for the subtitles.
export function draw(t, camera, selected, { map, names, symbols, near: nearNames, seen, words, bare, plan = 0, tell }) {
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
    for (const s of ships) add(s, s.len, { shape: s.type, name: s.name, sub: s.invented ? 'location estimated' : '', faint: s.invented, rank: s.type === 'carrier' ? 0 : s.type === 'destroyer' ? 4 : 2, alpha: 1 - merge });
    for (const u of units) {
      if (!u.planes.some(p => airborne(p, t))) continue;
      if (t > DEPART + 90 && !u.patrol && !u.scout && u.search == null && fleetPx < 260) continue; // shown as one strike, below
      let n = u.planes.filter(p => airborne(p, t)).length, name = u.name; const small = u.patrol || u.scout || u.search != null;
      if (!small && map > .5) { // on the map each carrier's fighters and bombers are one group
        if (u.id.endsWith('-b')) continue;
        n += units.find(x => x.id === u.ship + '-b').planes.filter(p => airborne(p, t)).length; name = ships.find(s => s.id === u.ship).name + '’s group';
      }
      const r = add(u, 13, { shape: 'plane', small, big: map > .5 && !small, name, sub: n > 1 ? `${n} aircraft` : '', rank: tell && u.patrol ? .4 : small ? 3 : 1, alpha: 1 - merge, tell: tell && !!u.patrol });
      if (r?.big && u.planes[0].centre) { // on the map a gathering group sits in the middle of its ring, clear of the ships
        const p0 = u.planes[0], k = clamp((t - p0.launch - 40) / 20, 0, 1) * clamp((DEPART + 30 - t) / 30, 0, 1); pose(ships.find(s => s.id === u.ship), t, P);
        const m = k > 0 && project(camera, P.x + p0.centre[0], 400, P.z - p0.centre[1], b); if (m) { r.x += (m.x - r.x) * k; r.y += (m.y - r.y) * k; }
      }
    }
  }
  // The American ships, the same way: one symbol for the force until its ships can be told apart.
  const um = usMoved(t), us0 = places.find(p => p.id === 'us'); q.set(us0.e + um[0], 0, -us0.n - um[1] + 9000); const usMerge = clamp((100 - 15000 * focal / camera.position.distanceTo(q)) / 35, 0, 1), usSeen = seen('us');
  if (usMerge < 1 && usSeen > .02) for (const s of usShips) add(s, s.len, { side: 'us', shape: s.type, name: s.name, sub: s.invented ? 'location estimated' : '', faint: s.invented, rank: s.type === 'carrier' ? 0 : s.type === 'destroyer' ? 4 : 2, alpha: (1 - usMerge) * usSeen });
  q.set(f[0] + 1000, 0, -f[1] - 5000);
  if (merge > 0) { const p = project(camera, q.x, 0, q.z, a); pose(ships[0], t, P); const h = P.heading, e = p && project(camera, q.x + Math.sin(h) * p.depth * .05, 0, q.z - Math.cos(h) * p.depth * .05, b);
    if (p) list.push({ dir: e && [e.x - p.x, e.y - p.y], o: ships[0], x: p.x, y: p.y, depth: p.depth, px: 0, big: true, shape: 'force', name: 'Kido Butai', sub: '4 carriers, 16 escorts', rank: 0, alpha: merge }); }
  if (t > DEPART + 90 && fleetPx < 260) { const r = add(units.find(u => u.id === 'hiryu-b'), 0, { big: true, shape: 'plane', name: 'Midway strike', sub: '108 aircraft', rank: 1, alpha: 1 }), f = list.find(s => s.shape === 'force');
    if (r && f && Math.hypot(r.x - f.x, r.y - f.y) < 60) list.pop(); } // still too close to the fleet to tell apart
  const far = clamp(1.6 - fleetPx / 60, 0, 1), show = map * far * Math.max(names, symbols);
  const dates = show > .02 ? routes.flatMap(r => { const k = seen(r.id === 'us' ? 'us' : 'route-' + r.id); return k > 0 ? route(r, t, camera, show, k) : []; }) : [];
  if (plan > 0 && show > .02) searchPlan(t, camera, show * plan);
  for (const p of places) if (!p.flight || t >= p.t) add(p, 0, { side: p.sub || p.force ? 'jp' : 'us', small: p.force || p.flight, shape: p.flight ? 'plane' : p.sub ? 'sub' : p.force || p.id === 'us' ? 'force' : 'island', faint: p.invented, name: p.unnamed ? '' : p.name, sub: p.unnamed ? '' : p.note, rank: p.kind === 'place' && !p.force && !p.sub ? .5 : p.id === 'convoy' ? .8 : p.minor || p.flight ? 1.5 : p.sub ? 1.6 : 1, alpha: far * seen(p.sub ? 'subs' : p.flight ?? p.id) * (p.id === 'us' ? usMerge : 1) });

  // The circles where each carrier's planes gather, dotted, while they do.
  if (Math.max(names, symbols) > 0 && t > LAUNCHES[0].t && t < DEPART + 12) for (const L of LAUNCHES) {
    const u = units.find(x => x.id === L.ship + '-f'), p0 = u.planes[0]; if (t < p0.launch + p0.roll) continue;
    pose(ships.find(s => s.id === L.ship), t, P); const cx = P.x + p0.centre[0], cz = P.z - p0.centre[1], mid = project(camera, cx, 400, cz, a); if (!mid) continue;
    const show = clamp((GATHER_RADIUS * focal / mid.depth - 9) / 6, 0, 1) * Math.max(map, clamp((camera.position.y - 2500) / 2500, 0, 1)) * clamp((t - p0.launch - 30) / 20, 0, 1) * clamp((DEPART + 12 - t) / 12, 0, 1) * (1 - merge); if (show < .02) continue;
    g.beginPath(); let pen = false; for (let i = 0; i <= 60; i++) { const h = i / 60 * 2 * Math.PI, p = project(camera, cx + Math.sin(h) * GATHER_RADIUS, 400, cz + Math.cos(h) * GATHER_RADIUS, b); if (!p) { pen = false; continue; } pen ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y); pen = true; }
    g.globalAlpha = show * .75; g.lineCap = 'round'; g.setLineDash([.1, 6]); g.lineWidth = 2; g.strokeStyle = JP_LINE; g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
  }
  // Planes too far off to make out, though the ships aren't: a small plane shape for each.
  const mini = (nearNames || symbols) && symbols > .02 ? 1 - map : 0;
  const seat = []; // each marker is far bigger than its plane, so where planes fly close together show only some: leaders first
  if (mini > .02) for (const p of [...byRank, ...places.filter(p => p.flight)]) { if (p.flight ? t < p.t || seen(p.flight) < .5 : !airborne(p, t)) continue; pose(p, t, P);
    const s = project(camera, P.x, P.y, P.z, a); if (!s || s.x < -9 || s.x > W + 9 || s.y < -9 || s.y > H + 9) continue; const px = p.len * focal / s.depth, k = mini * clamp((8 - px) / 3, 0, 1); if (k < .02) continue;
    if (seat.some(o => Math.abs(o[0] - s.x) < 10 && Math.abs(o[1] - s.y) < 10)) continue; seat.push([s.x, s.y]);
    const sx = s.x, sy = s.y, e = project(camera, P.x + Math.sin(P.heading) * s.depth * .02, P.y, P.z - Math.cos(P.heading) * s.depth * .02, b);
    g.save(); g.globalAlpha = k; g.translate(sx, sy); if (e) g.rotate(Math.atan2(e.y - sy, e.x - sx)); g.scale(.42, .42); g.lineWidth = 3; g.strokeStyle = 'rgba(246,240,223,.8)'; g.stroke(SHAPE.plane); g.fillStyle = p.flight ? US : JP; g.fill(SHAPE.plane); g.restore();
  }

  list.sort((x, y) => (y.big ? 1 : 0) - (x.big ? 1 : 0) || (x.tell ? -1 : y.tell ? 1 : 0) || (x.o === selected ? -1 : y.o === selected ? 1 : 0) || x.rank - y.rank || x.depth - y.depth);
  const drawn = []; if (words) taken.push(words); taken.push([0, 0, 230, 62], [W - 300, 0, 300, 42]); // and the corners
  for (const s of list) {
    if (words && s.o.kind !== 'place' && !s.big && !free(s.x - 17, s.y - 14, 34, 28)) continue;
    if (s.o.flight === 'b17' && s.o.unnamed) continue;
    const sel = s.tell || s.o === selected || (selected?.unit && s.o === selected.unit), fade = map * s.alpha;
    if (s.o.kind === 'unit' && s.px > 9) { continue; }
    if (fade > .02) {
      if (s.rank > 1 && s.o.kind !== 'place' && !sel && drawn.some(d => Math.abs(d.x - s.x) < (s.rank === 4 ? 48 : 30) && Math.abs(d.y - s.y) < (s.rank === 4 ? 36 : 22))) continue; // don't pile up
      drawn.push(s);
    } else if (s.alpha < .05 || (s.o.kind === 'place' && s.alpha < .05)) continue;
    s.fade = fade; s.sel = sel; hits.push({ o: s.o, x: s.x, y: s.y, r: Math.max(24, Math.min(s.px / 2, 160)) });
  }
  if (symbols > .02) { for (const s of drawn.slice().reverse()) symbol(s, s.fade * symbols, s.sel); for (const s of drawn) { const r = s.o.kind === 'place' || s.big ? room(s) : 17; taken.push([s.x - r, s.y - r * .8, 2 * r, 1.6 * r]); } }
  else if (names > .02) for (const s of drawn) { g.globalAlpha = s.fade * names; g.fillStyle = s.side === 'us' ? US : JP; g.beginPath(); g.arc(s.x, s.y, s.big ? 4 : 2.5, 0, 7); g.fill(); g.globalAlpha = 1; }
  const past = seen('past'); if (past > .02 && show > .02 && names > .02 && camera.position.y > 3e6) for (const [n, d, la, lo] of PAST) { const { e, n: north } = spot([la, lo]), p = project(camera, e, 0, -north, a); if (!p) continue;
      g.globalAlpha = show * past; g.beginPath(); g.arc(p.x, p.y, 5, 0, 7); g.fillStyle = JP; g.fill(); g.lineWidth = 1.6; g.strokeStyle = IVORY; g.stroke(); const at = clamp(p.x, 52, W - 52); small(n, at, p.y - 18, show * past, 16); small(d, at, p.y + 18, show * past, 13); }
  for (const s of list) { if (s.fade === undefined) continue;
    // Up close, name only what can be seen: ships from about 4 pixels long, planes from about 2.
    const close = map < .5, a = close ? s.alpha * nearNames * (1 - 2 * map) * (s.o.kind === 'place' ? 0 : clamp((s.px - (s.o.kind !== 'unit' ? 3 : mini > .02 ? .3 : 1.3)) / (mini > .02 && s.o.kind === 'unit' ? .2 : 1.2), 0, 1)) : s.fade * names * (2 * map - 1);
    if (s.o.kind === 'place' || s.big) { if (a > .02 && s.name) tag(s, a, s.o.side ?? (s.o.sub ? s.o.invented ? -1 : 0 : s.shape === 'island' ? 1 : 2)); continue; }
    if (a > .02) text(s, s.y + (close ? Math.min(s.px * .14, 48) + 10 : symbols > .02 ? s.shape === 'force' ? 26 : s.big ? 20 : 15 : 8), a, s.sel, close); }
  if (map < .5 && nearNames > .02) { const m = places.find(p => p.id === 'midway'), n = nearNames * (1 - 2 * map), far = Math.hypot(m.e - camera.position.x, camera.position.y, m.n + camera.position.z);
    if (far < 12000) for (const i of ISLANDS) { if (!i.name) continue; const p = project(camera, m.e + i.label[0], 0, -m.n - i.label[1], a); if (p) small(i.name, p.x, p.y + 26, n, 15); }
    else if (far < 90000) { const p = project(camera, m.e, 0, -m.n, a); if (p) small('Midway', p.x, p.y + 30, n, 16); } }
  // Name the plane being followed, and any named airman's plane close by.
  if (show > .02 && names > .02) { for (const [p, d, over] of dates) if (p && p.x > 0 && p.x < W) small(d, p.x, p.y + (over ? 24 : -14), show);
    for (const [n, la, lo] of LABELS) { const { e, n: north } = spot([la, lo]), p = project(camera, e, 0, -north, a); if (p) small(n, p.x, p.y, show, 15); } }
  if (nearNames > .02 && map < .5) for (const p of planes) { if (p !== selected && !p.person) continue; if (p !== selected && (!airborne(p, t) || p.scout)) continue;
    pose(p, t, P); const s = project(camera, P.x, P.y, P.z, a); if (!s) continue; const px = p.len * focal / s.depth; if (px < 9) continue;
    text({ x: s.x, y: s.y, name: p.name }, s.y + px * .28 + 10, nearNames * (1 - 2 * map), p === selected, true); }
  for (const p of planes) { pose(p, t, P); const s = project(camera, P.x, P.y, P.z, a); if (s && (p.len * focal / s.depth > 9 || mini > .5 && airborne(p, t))) hits.push({ o: p, x: s.x, y: s.y, r: Math.max(p.len * focal / s.depth > 9 ? 16 : 11, p.len * focal / s.depth / 2), top: 1 }); }
}
export function hitAt(x, y) {
  let best = null, score = 1;
  for (const h of hits) { const d = Math.hypot(h.x - x, h.y - y) / h.r - (h.top ? .3 : 0); if (d < score) { score = d; best = h.o; } }
  return best?.kind === 'unit' ? best.planes[0] : best;
}
