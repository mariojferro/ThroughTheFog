// Checks the movement against the timeline: launch times, counts, speeds, no jumps.
import { places, planes, units, ships, planeEN, airborne, fleet, pose } from '../src/sim.js';
import { readFileSync } from 'node:fs';
import { SHORT, LONG, REAL } from '../src/story.js';
const SHOTS = LONG.shots;
import { WEATHER, cloudNoise } from '../src/weather.js';
import { at, DEPART, START, END } from '../src/data.js';
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok    ' : 'FAIL  ') + m); if (!c) bad++; };
const strike = planes.filter(p => !p.path && !p.unit.patrol), patrol = planes.filter(p => p.unit?.patrol);
ok(strike.length === 108, `strike is 108 aircraft (${strike.length})`);
ok(patrol.length === 11, `patrol is 11 (${patrol.length})`);
ok(ships.length === 20, `20 ships placed (${ships.length})`);
for (const [s, t] of [['akagi', at(4, 26)], ['hiryu', at(4, 28)], ['kaga', at(4, 30)], ['soryu', at(4, 30)]]) {
  const L = planes.filter(p => p.ship.id === s && !p.scout).map(p => p.launch);
  ok(Math.min(...L) === t && Math.max(...L) < t + 420, `${s} launches over seven minutes from its start time`);
}
const inv = ships.filter(s => s.invented), cv = ships.filter(s => s.type === 'carrier'), gap = (a, b) => Math.hypot(a.e - b.e, a.n - b.n);
ok(inv.length === 7 && inv.every(s => cv.some(c => gap(s, c) <= 20000)), 'the 7 invented destroyers are within 20 km of a carrier');
ok(inv.every(s => ships.every(o => o === s || gap(s, o) > 3000)), 'and at least 3 km from every other ship');
let mx = [0], mn = [1e9], acc = [0], low = [1e9];
for (const p of planes) for (let t = p.launch + p.roll + .2; t < END - 1; t += 1) {
  const a = planeEN(p, t), b = planeEN(p, t + .5), c = planeEN(p, t + 1);
  const v1 = [0, 1, 2].map(i => (b[i] - a[i]) * 2), v2 = [0, 1, 2].map(i => (c[i] - b[i]) * 2), s = Math.hypot(...v1);
  const g = Math.hypot(...v1.map((x, i) => (v2[i] - x) * 2)) / 9.81, w = `${p.id} ${new Date(t * 1000).toISOString().slice(11, 19)}`;
  if (s > mx[0]) mx = [s, w]; if (s < mn[0]) mn = [s, w]; if (g > acc[0]) acc = [g, w]; if (a[2] < low[0]) low = [a[2], w];
}
const kt = v => (v / .5144).toFixed(0) + ' knots';
ok(mx[0] < 110, `fastest ${kt(mx[0])} (${mx[1]})`); ok(mn[0] > 24, `slowest ${kt(mn[0])} (${mn[1]})`);
ok(acc[0] < 2.5, `hardest manoeuvre ${acc[0].toFixed(2)} g (${acc[1]})`); ok(low[0] > 5, `lowest height ${low[0].toFixed(0)} m (${low[1]})`);
let j = 0; for (const p of strike) j = Math.max(j, Math.hypot(...planeEN(p, DEPART - .001).map((x, i) => x - planeEN(p, DEPART)[i])));
ok(j < 2, `no jump when the strike departs (${j.toFixed(2)} m)`);
const f = fleet(at(5, 0)), T = planeEN(planes.find(p => p.id === 'hiryu-b-0'), at(5, 0));
console.log(`      at 5:00 the fleet has moved ${(Math.hypot(...f) / 1852).toFixed(1)} nm; Tomonaga is ${(Math.hypot(T[0] - f[0], T[1] - f[1]) / 1852).toFixed(1)} nm away at ${T[2].toFixed(0)} m`);
const spots = planes.filter(p => p.spot != null); ok(spots.every(p => p.spot < p.deckLen / 2 - 80), `every plane has 80 m or more ahead; Tomonaga has ${(108.5 - planes.find(p => p.id === 'hiryu-b-0').spot).toFixed(0)} m (book: 135)`);
const { N, d } = cloudNoise(); let c = 0; for (let i = 0; i < N * N; i++) if (d[i * 4] / 255 > 1 - WEATHER.cover) c++;
ok(Math.abs(c / N / N - .8) < .02, `cloud covers ${(c / N / N * 100).toFixed(0)}% of the sky over the fleet (reported: eight-tenths)`);
ok(WEATHER.base[1] + WEATHER.thick < 2000, 'the lowest fighter patrol, at 2,000 m, is above the cloud tops');
const long = SHOTS.flatMap(s => s.lines).filter(l => l.length > 125); ok(!long.length, `no subtitle is too long to read (${SHOTS.flatMap(s => s.lines).filter(l => l.length).length} lines)`);
for (const V of [SHORT, LONG]) for (const [i, id] of [['akagi-f-0', 'Shirane'], ['hiryu-b-0', 'Tomonaga'], ['chikuma-1', 'Chikuma No. 1'], ['tone-4', 'Tone No. 4']]) {
  const L = planes.find(p => p.id === i).launch, s = V.shots.find(s => L >= s.t && L < s.t + s.dur * (s.rate ?? 1) && !s.rate && !/^(fleet|groups)$/.test(s.look)); ok(!!s, `the story is watching when ${id} leaves (${V === SHORT ? 'short' : 'full'}, shot ${V.shots.indexOf(s) + 1})`); }
{ // every line, its number and its core or extra mark, against the script
  const plain = s => s.replace(/’/g, "'").replace(/\s+/g, ' ').trim(), text = readFileSync(new URL('../docs/script-dawn-omniscient.md', import.meta.url), 'utf8');
  const script = [...text.matchAll(/^> \*\*(\d+\.\d+) ([CE])\*\* (.*)$/gm)].map(m => [m[1], m[2], plain(m[3].replace(/ \*\([^)]*\)\*$/, ''))]);
  const told = V => { const r = {}; for (const s of V.shots) s.ids.forEach((id, i) => { if (id) r[id] = plain((r[id] ?? '') + ' ' + s.lines[i]); }); return JSON.stringify(Object.entries(r)); };
  const want = f => JSON.stringify(script.filter(f).map(([id, , l]) => [id, l]));
  ok(script.length === 98 && told(LONG) === want(() => true), `the full story matches the script (${script.length} lines)`);
  ok(told(SHORT) === want(l => l[1] === 'C'), `the short one is exactly its ${script.filter(l => l[1] === 'C').length} core lines`);
  ok(told(REAL) === want(l => l[0] !== '13.3'), 'real time has every line except the one about sped-up time'); }
for (const V of [SHORT, LONG]) ok(V.shots.every((s, i, a) => !i || s.t >= a[i - 1].t + a[i - 1].dur * (a[i - 1].rate ?? 1) - .01), 'the story never runs backwards');
ok(REAL.shots.every((s, i) => !s.rate && Math.abs(s.t - (i ? REAL.shots[i - 1].t + REAL.shots[i - 1].dur : START)) < .01) && Math.abs(REAL.length - (END - START)) < .01, `the real-time version skips nothing and never speeds up (${REAL.shots.length} shots, ${(REAL.length / 60).toFixed(0)} minutes)`);
ok(REAL.shots.every(s => !(s.quiet && s.look.includes('-')) || planes.find(p => p.id === s.look).launch <= s.t + 15), 'quiet shots of a plane start once it is leaving or in the air'); console.log(`      the story lasts ${(SHORT.length / 60).toFixed(1)} minutes, the full one ${(LONG.length / 60).toFixed(1)}`);
{ const subs = places.filter(p => p.sub), us = places.find(p => p.id === 'us'), mid = places.find(p => p.id === 'midway'), nm = (a, b) => Math.hypot(a.e - b.e, a.n - b.n) / 1852, near = Math.min(...subs.map(s => Math.hypot(s.e, s.n) / 1852));
  ok(subs.length === 12 && near > 200, `12 submarines, none within ${Math.floor(near / 10) * 10} nm of the carriers`);
  ok(nm(subs[0], mid) < 30, `I-168 is ${nm(subs[0], mid).toFixed(0)} nm from Midway`);
  ok(subs.slice(1).every(s => s.e > us.e), 'both submarine lines lie east of the American carriers, which had already passed them'); }
{ const nm = id => { const p = places.find(p => p.id === id); return Math.hypot(p.e, p.n) / 1852; }, S = Object.fromEntries(places.map(p => [p.id, p]));
  ok(Math.abs(nm('main') - 542) < 15, `Yamamoto is ${nm('main').toFixed(0)} nm from the carriers (Bates: 542)`);
  ok(Math.hypot(S.guard.e - S.mines.e, S.guard.n - S.mines.n) / 1609 < 1000, 'the fleet spreads across nearly a thousand miles');
  for (const T of [SHORT, LONG, REAL]) ok(['main', 'convoy', 'subs', 'us', 'route-carriers', 'pby', 'sbd', 'b17', 'past'].every(w => T.seen(w, 0) === 0 && T.seen(w, T.length) === 1), 'the map holds each force back, then shows it'); }
process.exit(bad ? 1 : 0);
