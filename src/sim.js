// Where everything is at any moment. Each position is worked out directly from the
// clock, so time can run, jump or go backwards.
// World axes, in metres: x east, y up, z south. The origin is Akagi at 4:30.
import { FIELD, FIELD_COURSE } from './midway.js';
import { SHIPS, INVENTED_DESTROYERS, TRACK, LAUNCHES, FLOATPLANES, LAUNCH_SPAN, GATHER_RADIUS, DEPART,
  STRIKE_KNOTS, STRIKE_BEARING, KNOT, NM, PLACES, FORCES, ROUTES, SUBS, US_FLIGHTS, US_FORCES, FLEET_AT_430, START, END, at } from './data.js';

const D = Math.PI / 180, TAU = Math.PI * 2, { sin, cos, min, max, hypot, PI } = Math;
const clamp = (v, a, b) => min(b, max(a, v));
export const ease = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const wrap = a => { a = (a + PI) % TAU; return (a < 0 ? a + TAU : a) - PI; };
const G = 9.81;

// ---- Ships -------------------------------------------------------------
const TURN_TIME = 60; // seconds for the fleet to swing onto a new course: invented

export function course(t) { // radians, clockwise from north
  let c = TRACK[0].course;
  for (let i = 1; i < TRACK.length; i++) c += (TRACK[i].course - TRACK[i - 1].course) * ease((t - TRACK[i].t) / TURN_TIME);
  return c * D;
}
const speed = t => {
  let k = TRACK[0].knots;
  for (let i = 1; i < TRACK.length; i++) k += (TRACK[i].knots - TRACK[i - 1].knots) * ease((t - TRACK[i].t) / TURN_TIME);
  return k * KNOT;
};
const T0 = START - 60, trackE = [0], trackN = [0];
for (let t = T0; t < END + 120; t++) {
  const i = t - T0, v = speed(t + .5), c = course(t + .5);
  trackE.push(trackE[i] + v * sin(c)); trackN.push(trackN[i] + v * cos(c));
}
const at430 = at(4, 30) - T0, baseE = trackE[at430], baseN = trackN[at430];
export function fleet(t) { // metres east and north the whole fleet has moved since 4:30
  const x = clamp(t - T0, 0, trackE.length - 1.001), i = x | 0, f = x - i;
  return [trackE[i] + (trackE[i + 1] - trackE[i]) * f - baseE, trackN[i] + (trackN[i + 1] - trackN[i]) * f - baseN];
}

export const ships = [];
for (const s of SHIPS) {
  ships.push({ ...s, kind: 'ship' });
  if (s.guard) {
    const { name, ahead, right } = s.guard, c = 130 * D;
    ships.push({ id: s.id + '-guard', name, type: 'destroyer', kind: 'ship', len: 118, beam: 11,
      e: s.e + ahead * sin(c) + right * cos(c), n: s.n + ahead * cos(c) - right * sin(c) });
  }
}
INVENTED_DESTROYERS.forEach(([e, n], i) => ships.push({ id: `destroyer-${i + 1}`, name: `Destroyer ${i + 1}`, type: 'destroyer',
  kind: 'ship', len: 118, beam: 11, e, n, invented: true }));
const shipById = Object.fromEntries(ships.map(s => [s.id, s]));
const shipEN = (s, t) => { if (s.us) { const d = usMoved(t); return [s.e + d[0], s.n + d[1]]; } const f = fleet(t); return [s.e + f[0], s.n + f[1]]; };

// The American carriers and their escorts, moving on their own course.
const US = PLACES.find(p => p.id === 'us'), usC = US.course * D;
export const usMoved = t => [sin(usC) * US.knots * KNOT * (t - at(4, 30)), cos(usC) * US.knots * KNOT * (t - at(4, 30))];
export const usShips = [];
for (const F of US_FORCES) {
  const e0 = US.nm * NM * sin(US.bearing * D), n0 = US.nm * NM * cos(US.bearing * D) + F.n;
  const put = (s, ahead, right) => usShips.push({ kind: 'ship', us: true, ...s, e: e0 + ahead * sin(usC) + right * cos(usC), n: n0 + ahead * cos(usC) - right * sin(usC) });
  for (const s of F.ships) put(s, s.ahead, s.right);
  const ring = (names, r, turn, s) => names.forEach((name, i) => { const a = (i + turn) / names.length * TAU; put({ id: 'us-' + name.toLowerCase().replace(' ', '-'), name, invented: true, ...s, ...(name === 'Atlanta' ? { type: 'light cruiser', len: 165, beam: 16 } : {}) }, r * cos(a), r * sin(a)); });
  ring(F.cruisers, F.rings[0], .5, { type: 'heavy cruiser', len: 180, beam: 19 }); ring(F.destroyers, F.rings[1], 0, { type: 'destroyer', len: 106, beam: 11 });
}
for (const s of usShips) shipById[s.id] = s;

// Latitude and longitude to metres from the fleet. A flat map: east-west distance is measured at the middle latitude.
export function spot([la, lo]) {
  const [lat, lon] = FLEET_AT_430; return { e: ((lo - lon + 540) % 360 - 180) * 60 * NM * cos((lat + la) / 2 * D), n: (la - lat) * 60 * NM };
}
export const places = PLACES.map(p => ({ ...p, len: 0,
  e: p.nm * NM * sin(p.bearing * D), n: p.nm * NM * cos(p.bearing * D) }))
  .concat(SUBS.map(s => ({ ...s, len: 0, sub: true, ...spot(s.at) })), FORCES.map(s => ({ ...s, len: 0, force: true, ...spot(s.at) })));
for (const f of US_FLIGHTS) { // each plane on its own straight line out
  const a = places.find(p => p.id === f.from), b = places.find(p => p.id === f.to);
  for (let i = 0; i < f.n; i++) { const deg = b ? Math.atan2(b.e - a.e, b.n - a.n) / D : f.bearings[0] + (f.bearings[1] - f.bearings[0]) * (i + .5) / f.n;
    const t0 = f.t + i * f.gap, d = f.from === 'us' ? usMoved(t0) : FIELD;
    places.push({ id: `${f.id}-${i + 1}`, type: f.type, up: f.up, deck0: f.from === 'us' ? 17 : 2, run: f.from === 'us' ? usC : FIELD_COURSE, flight: f.id, name: f.name, note: f.note, unnamed: i !== f.label, len: f.id === 'sbd' ? 10 : 20, e: a.e + d[0], n: a.n + d[1], course: deg, t: t0, v: f.knots * KNOT }); }
}
export const routes = ROUTES.map(r => ({ ...r, path: r.path.map(p => ({ ...spot(p), date: p[2] })) }));

// ---- Planes ------------------------------------------------------------
// Rough shapes and numbers for each type. Accelerations are set so the deck runs match
// Shattered Sword: about 80 m for a Zero, about 120 m for a loaded torpedo bomber.
export const TYPES = {
  zero: { name: 'Zero fighter', len: 9.1, span: 12, accel: 2.6, row: 9.5 },
  val: { name: 'Type 99 dive bomber', len: 10.2, span: 14.4, accel: 2.1, row: 13 },
  kate: { name: 'Type 97 torpedo bomber', len: 10.3, span: 15.5, accel: 1.9, row: 13.5 },
  jake: { name: 'Type 0 floatplane', len: 11.3, span: 14.5 },
  dave: { name: 'Type 95 floatplane', len: 8.8, span: 11 },
};
const STRIKE_V = STRIKE_KNOTS * KNOT;
const REL_V = STRIKE_V - 20 * KNOT;      // speed around the circle, measured from the moving carrier
const OMEGA = REL_V / GATHER_RADIUS;
const OUT = STRIKE_BEARING * D;
const JOIN = 270;                        // seconds to close up after reaching the circle: invented

export const planes = [], units = [];
export const SBD = { name: 'Dauntless dive bomber', len: 10.1, span: 12.7, row: 10.5 };
// Place in a wedge, metres behind and right of the leader. Spacing is invented. Hiryu's bombers
// flew in pairs (reported, P 626), the others in threes.
const slotIn = (i, size) => {
  const v = i / size | 0, k = i % size, row = Math.ceil(v / 2), side = v === 0 ? 0 : v % 2 ? -1 : 1;
  return [row * 55 + (k ? 18 : 0), side * row * 45 + (k === 1 ? -18 : k === 2 ? 18 : 0)];
};

// Curve from the bow to the circle (or patrol area), measured from the moving carrier.
function planPath(p, L) {
  const u = p.unit;
  if (u.search != null) return planScout(p, u.search);
  const pat = u.patrol, r = pat ? 2600 : GATHER_RADIUS, d = L.turn;
  p.radius = r; p.dir = d;
  const c = course(p.launch + p.roll);
  let [a, b] = pat ? [pat.ahead, pat.right] : L.gather;
  if (pat) { // patrol areas are set from Akagi; shift them to this carrier
    const e = p.ship.e, n = p.ship.n; a -= e * sin(c) + n * cos(c); b -= e * cos(c) - n * sin(c);
  }
  p.centre = [a * sin(130 * D) + b * cos(130 * D), a * cos(130 * D) - b * sin(130 * D)];
  const bow = [p.deckLen / 2 * sin(c), p.deckLen / 2 * cos(c)];
  const toC = Math.atan2(p.centre[0] - bow[0], p.centre[1] - bow[1]);
  p.entry = pat ? toC + d * .35 : c + d * 45 * D; // heading when joining the circle
  const E = circle(p, p.entry), dist = hypot(E[0] - bow[0], E[1] - bow[1]);
  const m0 = [sin(c) * dist * .9, cos(c) * dist * .9], m1 = [sin(p.entry) * dist * .9, cos(p.entry) * dist * .9];
  p.curve = []; let s = 0, last = bow;
  for (let i = 0; i <= 80; i++) {
    const q = i / 80, q2 = q * q, q3 = q2 * q, h = [2 * q3 - 3 * q2 + 1, q3 - 2 * q2 + q, -2 * q3 + 3 * q2, q3 - q2];
    const pt = [0, 1].map(j => h[0] * bow[j] + h[1] * m0[j] + h[2] * E[j] + h[3] * m1[j]);
    s += hypot(pt[0] - last[0], pt[1] - last[1]); p.curve.push([s, ...pt]); last = pt;
  }
  // Speed builds from takeoff to cruise at 1.2 m/s each second.
  p.tUp = max(0, (REL_V - p.v0) / 1.2); const sUp = p.v0 * p.tUp + .6 * p.tUp ** 2;
  p.arrive = s > sUp ? p.tUp + (s - sUp) / REL_V : (-p.v0 + Math.sqrt(p.v0 ** 2 + 2.4 * s)) / 1.2;
  p.off = pat ? 0 : d * (wrap(d * (p.entry - leadHeading(p, p.launch + p.roll + p.arrive)) + .2 * PI) - .2 * PI);
}
const circle = (p, h, r = p.radius) => [p.centre[0] - p.dir * r * cos(h), p.centre[1] + p.dir * r * sin(h)];
// The leader's heading round the circle is set so that it points at Midway at exactly 4:45.
const leadHeading = (p, t) => OUT + p.dir * OMEGA * (t - DEPART);

const cruiseUp = p => p.unit.patrol ? p.unit.patrol.up : p.unit.type === 'zero' ? 460 : 380;
const CLIMB = p => p.unit.patrol ? 9 : 4.5;
const height = (p, tau) => { // tau: seconds since leaving the bow
  const H = cruiseUp(p), up = CLIMB(p) * max(0, tau - 4) * ease(tau / 14);
  return max(p.deckH, H - softplus(H - p.deckH - up)); // levels off gently
};
const softplus = x => x > 400 ? x : 25 * Math.log1p(Math.exp(x / 25));

// Places in the whole strike, metres behind and right of Tomonaga: invented.
const STRIKE_SLOT = { 'hiryu-b': [0, 0, 0], 'soryu-b': [350, 420, 0], 'akagi-b': [1100, -350, 100], 'kaga-b': [1450, 450, 100],
  'hiryu-f': [150, -700, 500], 'soryu-f': [250, 1000, 500], 'akagi-f': [1200, -1100, 600], 'kaga-f': [1500, 1200, 600] };
const lead0 = {};
function strikePos(p, t) {
  const u = p.unit, T = t - DEPART;
  if (!lead0[u.id]) lead0[u.id] = circleWorld(u.planes[0], DEPART, OUT, [0, 0]);
  if (!lead0.tomo) lead0.tomo = circleWorld(units.find(q => q.id === 'hiryu-b').planes[0], DEPART, OUT, [0, 0]);
  const [e0, n0] = lead0[u.id], [te, tn] = lead0.tomo, [bk, rt, up] = STRIKE_SLOT[u.id];
  const k = ease(T / 1100), hE = sin(OUT), hN = cos(OUT);
  // Tomonaga eases off slightly at first so the others can catch up.
  const tgtE = te - bk * hE + rt * hN, tgtN = tn - bk * hN - rt * hE;
  const f = STRIKE_V * T, [b, s] = p.slot;
  return [e0 + (tgtE - e0) * k + f * hE - b * hE + s * hN, n0 + (tgtN - n0) * k + f * hN - b * hN - s * hE,
    cruiseUp(p) + (3000 + up - cruiseUp(p)) * ease(T / 1500)];
}
function circleWorld(p, t, h, slot, r) {
  const q = circle(p, h, r), [se, sn] = shipEN(p.ship, t), [b, s] = slot;
  return [se + q[0] - b * sin(h) + s * cos(h), sn + q[1] - b * cos(h) - s * sin(h)];
}

function carrierPlane(p, t) { // [east, north, up]
  const [se, sn] = shipEN(p.ship, t), c = course(t);
  const tau = t - p.launch;
  if (tau < p.roll) { // on deck, or rolling
    const T = TYPES[p.type], x = p.spot + (tau > 0 ? .5 * T.accel * tau * tau : 0), y = p.side * (1 - ease(tau / 4));
    return [se + x * sin(c) + y * cos(c), sn + x * cos(c) - y * sin(c), p.deckH];
  }
  const a = tau - p.roll, up = height(p, a);
  if (a < p.arrive) {
    const s = a < p.tUp ? p.v0 * a + .6 * a * a : p.v0 * p.tUp + .6 * p.tUp ** 2 + REL_V * (a - p.tUp);
    let i = 1; while (i < 80 && p.curve[i][0] < s) i++;
    const A = p.curve[i - 1], B = p.curve[i], f = clamp((s - A[0]) / (B[0] - A[0] || 1), 0, 1);
    return [se + A[1] + (B[1] - A[1]) * f, sn + A[2] + (B[2] - A[2]) * f, up];
  }
  if (p.unit.patrol) {
    const k = ease((a - p.arrive) / 60), h = p.entry + p.dir * REL_V / p.radius * (a - p.arrive);
    const [e, n] = circleWorld(p, t, h, [0, p.index * 60 * k]); return [e, n, up + p.index * 15 * k];
  }
  if (t >= DEPART) return strikePos(p, t);
  // Closing up: planes behind the leader cut inside the circle and planes ahead swing wide,
  // so each keeps its own speed steady.
  const span = min(JOIN, DEPART - 5 - (p.launch + p.roll + p.arrive)), y = clamp((a - p.arrive) / span, 0, 1);
  const q = y * y * y * (y * (y * 6 - 15) + 10), rate = 30 * y * y * (1 - y) ** 2 / span;
  const h = leadHeading(p, t) + p.off * (1 - q), r = REL_V / Math.abs(p.dir * OMEGA - p.off * rate);
  return [...circleWorld(p, t, h, [p.slot[0] * q, p.slot[1] * q], r), up];
}

for (const L of LAUNCHES) {
  const ship = shipById[L.ship], [deckLen, , deckH] = ship.deck;
  const total = L.units.reduce((a, u) => a + u.n, 0), gap = LAUNCH_SPAN / total;
  // Parking: work back from the bow end of the pack to the stern, three columns wide.
  const order = [];
  for (const u of L.units) for (let i = 0; i < u.n; i++) order.push([u, i]);
  const spots = []; let x = 0;
  for (let k = order.length - 1; k >= 0; k--) {
    const T = TYPES[order[k][0].type]; spots[k] = x; x += T.row / 3;
  }
  for (const u of L.units) units.push({ ...u, kind: 'unit', planes: [], ship: L.ship });
  order.forEach(([u, i], k) => {
    const unit = units.find(q => q.id === u.id), T = TYPES[u.type];
    const person = u.people?.[i] ?? (i === 0 ? u.lead : null);
    const p = { id: `${u.id}-${i}`, kind: 'plane', type: u.type, len: T.len, unit, index: i, ship, launch: L.t + k * gap,
      name: person ?? `${u.name} ${i + 1} of ${u.n}`, person: !!person,
      spot: -deckLen / 2 + 9 + spots[k], side: [0, -8.5, 8.5][k % 3], deckLen, deckH, turn: L.turn, slot: slotIn(i, u.id === 'hiryu-b' ? 2 : 3) };
    const run = deckLen / 2 - p.spot;
    p.roll = Math.sqrt(2 * run / T.accel); p.v0 = T.accel * p.roll; p.run = run;
    planPath(p, L); unit.planes.push(p); planes.push(p);
  });
}

const catapult = (p, t) => { const [e, n] = shipEN(p.ship, t), c = course(t), a = -p.ship.len * .22, r = Math.sign(p.aim) * p.ship.beam * .4;
  return [e + a * sin(c) + r * cos(c), n + a * cos(c) - r * sin(c)]; };
// Scouts: steered once, second by second, and stored.
export const scouts = FLOATPLANES.map(f => ({ ...f, kind: 'plane', scout: true, len: TYPES[f.type].len, person: !!f.people,
  crew: f.people?.[0], launch: f.t, ship: shipById[f.ship], roll: 0, deckH: 9 }));
for (const s of scouts) {
  s.aim = (s.ship.id === 'haruna' ? -1 : 1) * 60 * D; // catapult swung out to the side: invented
  const c = course(s.launch) + s.aim, [e, n] = catapult(s, s.launch);
  s.path = steer(s, s.launch, e, n, 9, c, 31);
  const u = { id: s.id + '-u', name: s.name, kind: 'unit', type: s.type, n: 1, planes: [s], ship: s.ship.id, scout: true };
  s.unit = u; s.index = 0; units.push(u); planes.push(s);
}
function planScout(p, bearing) {
  p.search = bearing; const t = p.launch + p.roll, c = course(t), [se, sn] = shipEN(p.ship, t);
  p.path = steer(p, t, se + p.deckLen / 2 * sin(c), sn + p.deckLen / 2 * cos(c), p.deckH, c, p.v0 + 10);
}
function steer(p, t, e, n, up, h, v) {
  const out = [[e, n, up]], top = 62;
  for (let T = t; T < END + 5; T++) {
    let want = (p.search ?? 0) * D;
    if (p.circle) { // round the fleet, always working toward a fixed distance
      const f = fleet(T), dE = e - f[0] - 2000, dN = n - f[1] - 5000, r = hypot(dE, dN);
      want = Math.atan2(dE, dN) + 90 * D * (1 + clamp((r - p.circle) / 6000, -.9, .9));
    }
    if (T > t + 12) h += clamp(wrap(want - h), -2.2 * D, 2.2 * D);
    v = min(top, v + .8); e += v * sin(h); n += v * cos(h); up = min(400, up + min(4, (T - t) * .4)); out.push([e, n, up]);
  }
  return { t, pts: out };
}
function pathAt(p, t) {
  const x = t - p.path.t;
  if (x < 0) return null;
  const i = min(p.path.pts.length - 2, x | 0), f = min(1, x - i), P = p.path.pts, a = P[max(0, i - 1)], b = P[i], c = P[i + 1], d = P[min(P.length - 1, i + 2)];
  return b.map((_, j) => .5 * (2 * b[j] + (c[j] - a[j]) * f + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * f * f + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * f ** 3));
}

export function planeEN(p, t) {
  if (p.path) {
    const q = pathAt(p, t); if (q) return q;
    if (!p.scout) return carrierPlane(p, min(t, p.launch + p.roll - 1e-4));
    const [e, n] = catapult(p, t); return [e, n, p.deckH];
  }
  return carrierPlane(p, t);
}
export const airborne = (p, t) => t >= p.launch + p.roll;

// American planes: a run along the deck or runway, then a turn onto the search line. Simple curves, not flown second by second.
function flightPose(o, t, out) {
  const x = max(0, t - o.t), go = x - 9 * (1 - Math.exp(-x / 9)), h = o.course * D, dh = wrap(h - o.run), T = 45; // metres per knot build up over the first seconds
  // Heading swings from the runway to the line between 20 and 65 seconds; summed in short steps so that it stays smooth.
  const head = s => o.run + dh * ease((s - 20) / T); let e = 0, n = 0;
  const end = min(x, 20 + T), k = 24, st = s => s - 9 * (1 - Math.exp(-s / 9));
  for (let i = 0; i < k; i++) { const a = end * i / k, b = end * (i + 1) / k, w = (st(b) - st(a)) * o.v, q = head((a + b) / 2); e += w * sin(q); n += w * cos(q); }
  if (x > end) { const w = (go - st(end)) * o.v; e += w * sin(h); n += w * cos(h); }
  out.x = o.e + e; out.z = -(o.n + n); out.y = o.deck0 + (o.up - o.deck0) * ease(max(0, x - 14) / (o.up / 3)); out.heading = head(x); out.pitch = x > 14 && x < o.up / 3 + 14 ? .06 : 0;
  out.bank = x > 20 && x < 20 + T ? dh * .18 * sin((x - 20) / T * PI) : 0; out.speed = o.v * (1 - Math.exp(-x / 9)); return out;
}

// Position plus the way it points. `out` is reused each frame.
export function pose(o, t, out = {}) {
  if (o.kind === 'ship') {
    const [e, n] = shipEN(o, t); out.x = e; out.y = 0; out.z = -n; out.heading = o.us ? usC : course(t); out.pitch = out.bank = 0; return out;
  }
  if (o.kind === 'unit') return pose(o.planes.find(p => airborne(p, t)) ?? o.planes[0], t, out);
  if (o.kind === 'place' && o.flight) return flightPose(o, t, out);
  if (o.kind === 'place') { const go = (o.knots ?? 0) * KNOT * (t - at(4, 30)), h = (o.course ?? 0) * D; out.x = o.e + sin(h) * go; out.y = 0; out.z = -(o.n + cos(h) * go); out.pitch = out.bank = 0; out.heading = h; return out; }
  const b = planeEN(o, t); out.x = b[0]; out.y = b[1 + 1]; out.z = -b[1];
  out.pitch = out.bank = 0; out.heading = course(t) + (o.aim ?? 0);
  if (!airborne(o, t)) return out;
  // Point along the flight path through the air; bank to suit the turn.
  const d = .6, a = planeEN(o, max(t - d, o.launch + o.roll)), c = planeEN(o, t + d);
  const v1 = [b[0] - a[0], b[1] - a[1]], v2 = [c[0] - b[0], c[1] - b[1]], sp = hypot(...v2) / d;
  out.heading = Math.atan2(c[0] - a[0], c[1] - a[1]);
  if (hypot(...v1) > 1) out.bank = clamp(Math.atan(wrap(Math.atan2(...v2) - Math.atan2(...v1)) / d * sp / G), -.9, .9) * ease((t - o.launch - o.roll) / 6);
  out.pitch = Math.atan2(c[2] - b[2], hypot(...v2)); out.speed = sp;
  return out;
}

// ---- Sun ---------------------------------------------------------------
// Height in degrees: -12 at 4:00, -6.3 at 4:30, on the horizon at about 4:58. Calculated.
const SUN = [[at(4, 0), -11.7], [at(4, 30), -6.3], [at(4, 58), -.6], [at(5, 5), .7]];
export const SUN_BEARING = 63;
export function sunHeight(t) {
  for (let i = 1; i < SUN.length; i++) if (t <= SUN[i][0] || i === SUN.length - 1) {
    const [a, x] = SUN[i - 1], [b, y] = SUN[i]; return x + (y - x) * (t - a) / (b - a);
  }
}
export const find = id => shipById[id] ?? planes.find(p => p.id === id) ?? units.find(u => u.id === id) ?? places.find(p => p.id === id);
for (const p of places) p.kind2 = p.kind, p.kind = 'place';

// Where to look for a subject: 'fleet', 'groups' (the fleet, with room for the planes circling south of it), a ship, a plane,
// 'x*' (a whole squadron: its middle, and its leader's heading), or a fixed point on the map. In world axes; heading in degrees.
const A = {};
export function aim(look, t, out = {}) {
  out.heading = 0;
  if (Array.isArray(look)) { out.x = look[0]; out.y = 0; out.z = -look[1]; return out; }
  if (look === 'fleet' || look === 'groups') { const f = fleet(t); out.x = f[0] + 1000; out.y = 0; out.z = -f[1] - 5000 + (look === 'groups' ? 3800 : 0); return out; }
  if (look.endsWith('*')) { const u = find(look.slice(0, -1)), n = u.planes.length; out.x = out.y = out.z = 0;
    for (const p of u.planes) { pose(p, t, A); out.x += A.x / n; out.y += A.y / n; out.z += A.z / n; } pose(u.planes[0], t, A); out.heading = A.heading / D; return out; }
  const o = find(look); pose(o, t, A); out.x = A.x; out.y = A.y + (o.deck ? 12 : o.kind === 'ship' ? 6 : 1.5); out.z = A.z; out.heading = A.heading / D; return out;
}
