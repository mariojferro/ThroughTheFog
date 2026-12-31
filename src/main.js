import * as THREE from 'three';
import { scene, update, renderClouds, resizeClouds, setPixels } from './scene.js';
import { find, fleet, pose, ships, usShips, planes, airborne, aim, usMoved, TYPES } from './sim.js';
import { flight } from './flight.js';
import * as sym from './symbols.js';
import { SHORT, LONG, REAL } from './story.js';
import { START, END, EVENTS, KNOT, at } from './data.js';

let last = {}; const $ = id => document.getElementById(id), D = Math.PI / 180, clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: true, powerPreference: 'high-performance' });
const camera = new THREE.PerspectiveCamera(45, 1, 1, 3e7);

// ---- State ---------------------------------------------------------------
let path = SHORT; // which version of the story: SHORT has the core lines, LONG all of them, REAL plays the whole hour
// mode: 'story' = the story's own camera, 'loose' = the story keeps playing while the viewer flies anywhere,
// 'free' = no story, just the clock.
let mode = 'story', playing = false, rate = 1, story = 0, leftAt = 0, clock = START, labels = 0, clean = false, blend = null;
const cam = { on: null, look: null, e: 0, n: 0, up: 0, yaw: 180, pitch: 60, dist: 40000 }; // The viewer's camera. on: the ship or plane it follows; look: a squadron, the fleet or a place on the map; if neither, e and n move with the fleet.
const nudge = { yaw: 0, pitch: 0, zoom: 1 }; // swinging or zooming while the story's camera is on its way somewhere; once it arrives, the camera is the viewer's
const telling = () => mode !== 'free';
const target = new THREE.Vector3(), P = {};

// Sharpness of the picture and of the clouds. If the device can't keep up, step down.
const QUALITY = [[1, .6], [.75, .45], [.55, .35], [.4, .25]]; let quality = 0, slow = 0, frames = 0, lock = false;
function pace(dt) {
  if (document.hidden || lock) return; frames++; if (dt > .034) slow++;
  if (frames >= 45) { if (slow > 28 && quality < QUALITY.length - 1) { quality++; resize(); } frames = slow = 0; }
}
function resize() {
  const w = innerWidth, h = innerHeight, r = Math.min(devicePixelRatio || 1, 2) * QUALITY[quality][0];
  renderer.setPixelRatio(r); renderer.setSize(w, h, false); setPixels(w * r, h * r); resizeClouds(w, h, QUALITY[quality][1]); camera.aspect = w / h; camera.setViewOffset(w, h, 0, h * .09, w, h); sym.resize(w, h, Math.min(devicePixelRatio || 1, 2));
}
addEventListener('resize', resize); resize();

const lookAt = (look, t, out) => { aim(look, t, P); out.set(P.x, P.y, P.z); return P.heading; }; // returns the heading of what is being watched, in degrees
const mix = (v, k) => Array.isArray(v) ? lerp(v[0], v[1], k) : v;
const smooth = k => k * k * (3 - 2 * k);
const A = new THREE.Vector3();
const back = (dist, w) => { const wide = Math.max(1, 1.15 / camera.aspect); return dist > 5000 ? Math.min(wide * (w ? 1.25 : 1), w ?? 2.3) : Math.min(wide, 1.35); }; // stand further back on a narrow screen
function shotView(s, k, t) { // what a shot shows, k of the way through
  let d = Array.isArray(s.dist) ? Math.exp(lerp(Math.log(s.dist[0]), Math.log(s.dist[1]), k)) : s.dist;
  const f = !s.from ? 1 : Math.abs(Math.log(s.dist[1] / s.dist[0])) < 1 ? k : (d - s.dist[0]) / (s.dist[1] - s.dist[0]); // slide across in step with the zoom
  if (s.from) lookAt(s.from, t, A); const h = lookAt(s.look, t, target); if (s.from) target.lerpVectors(A, target, f);
  d *= s.from ? lerp(back(s.dist[0], s.wasWide), back(s.dist[1], s.wide), k) : back(d, s.wide);
  return { x: target.x, y: target.y, z: target.z, yaw: mix(s.yaw, k) + (s.rel ? h : 0), pitch: mix(s.pitch, k), dist: d };
}
const turn = (a, b) => ((b - a + 540) % 360 + 360) % 360 - 180;
function between(a, b, k) { // fly from one view to another, pulling back on the way if they are far apart
  const p = flight(a.dist, b.dist, Math.hypot(a.x - b.x, a.z - b.z)).at(k), high = Math.log(p.w / Math.max(a.dist, b.dist));
  const pitch = lerp(a.pitch, b.pitch, k); return { x: lerp(a.x, b.x, p.u), y: lerp(a.y, b.y, p.u), z: lerp(a.z, b.z, p.u), yaw: a.yaw + turn(a.yaw, b.yaw) * k, pitch: high > 0 ? lerp(pitch, Math.max(pitch, 55), Math.min(1, high / 2.5)) : pitch, dist: p.w };
}
const settled = s => !s.glide && !s.from; // the camera is on its subject, not on its way there
function storyView(t) {
  const s = path.shotAt(story), k = smooth(clamp((story - s.at) / s.dur, 0, 1));
  const v = !s.glide ? shotView(s, k, t) : calm ? (k < .5 ? shotView(s.prev, 1, t) : shotView(s.next, 0, t)) : between(shotView(s.prev, 1, t), shotView(s.next, 0, t), k);
  const o = typeof s.look === 'string' && !/^(fleet|groups)$|\*$/.test(s.look) ? find(s.look) : null, least = Math.min(v.dist, o ? o.len * .9 : 300);
  nudge.zoom = clamp(nudge.zoom, least / v.dist, Math.max(1, 1.2e7 / v.dist)); nudge.pitch = clamp(nudge.pitch, -4 - v.pitch, 89 - v.pitch);
  v.yaw += nudge.yaw; v.pitch += nudge.pitch; v.dist *= nudge.zoom; return v;
}
function freeView(t) {
  if (cam.on) lookAt(cam.on.id, t, target); else if (cam.look) lookAt(cam.look, t, target);
  else { const f = fleet(t); target.set(cam.e + f[0], cam.up, -cam.n - f[1]); }
  const tilt = 60 * smooth(clamp((Math.log10(cam.dist) - 4.5) / 1.1, 0, 1)); // from far out, look down on the map, not across it
  return { x: target.x, y: target.y, z: target.z, yaw: cam.yaw, pitch: Math.max(cam.pitch, tilt), dist: cam.dist };
}
let view = null, open = 0;
function place(v) {
  const y = v.yaw * D, p = v.pitch * D;
  camera.position.set(v.x + v.dist * Math.sin(y) * Math.cos(p), Math.max(2.5, v.y + v.dist * Math.sin(p)), v.z - v.dist * Math.cos(y) * Math.cos(p));
  camera.up.set(v.pitch > 88 ? -Math.sin(y) : 0, v.pitch > 88 ? 0 : 1, v.pitch > 88 ? Math.cos(y) : 0);
  camera.near = clamp(Math.min(v.dist * .03, camera.position.y * .5), .4, 4000); camera.updateProjectionMatrix();
  camera.lookAt(v.x, v.y, v.z); camera.updateMatrixWorld(); view = v;
}

// The strip the subtitles use. A fixed height, so names don't flicker as lines come and go.
function words() { const b = $('caption').getBoundingClientRect(), w = Math.min(680, innerWidth), h = innerWidth < 600 ? 125 : 85; return b.width ? [(innerWidth - w) / 2, b.bottom - h, w, h] : null; }

// ---- Leaving and rejoining the story --------------------------------------
function release(follow) { // the viewer takes the camera, staying on whatever it was watching; the story goes on
  if (mode !== 'story') return;
  const s = path.shotAt(story), v = view ?? storyView(clock), f = fleet(clock); mode = 'loose'; blend = null;
  cam.on = null; cam.look = follow === undefined && settled(s) ? s.look : null; if (typeof cam.look === 'string' && !/^(fleet|groups)$|\*$/.test(cam.look)) { cam.on = find(cam.look); cam.look = null; }
  if (follow !== undefined) cam.on = follow;
  Object.assign(cam, { yaw: v.yaw, pitch: v.pitch, dist: v.dist, e: v.x - f[0], n: -v.z - f[1], up: v.y }); calmDown();
  ui();
}
function silence() { if (!telling()) return; release(); leftAt = story; mode = 'free'; rate = 1; ui(); } // stop the story, keep the clock
function calmDown() { Object.assign(nudge, { yaw: 0, pitch: 0, zoom: 1 }); }
function rejoin(s, keepCamera) { startBlend(); calmDown(); mode = keepCamera ? 'loose' : 'story'; if (keepCamera) blend = null; story = clamp(s, 0, path.length - .02); clock = path.clockAt(story); playing = true; ui(); }
function guided() { startBlend(); calmDown(); mode = 'story'; ui(); }
function rewind() { // back fifteen seconds
  if (telling()) { startBlend(); if (mode === 'loose') blend = null; story = Math.max(0, story - 15); clock = path.clockAt(story); } else clock = Math.max(START, clock - 15 * rate); ui();
}
function usePath(p) { // switch versions, staying at the same moment
  if (p === path) return; const was = path.clockAt(leftAt), now = clock; path = p; leftAt = path.storyAtClock(was); if (telling()) { story = clamp(path.storyAtClock(now), 0, path.length - .02); clock = path.clockAt(story); if (mode === 'story') startBlend(); }
}
function startBlend() { if (view && !calm) blend = { from: { ...view }, k: 0, time: 2.2 }; }
function follow(o, dist) {
  release(o); startBlend(); cam.on = o; cam.look = null; const len = o.len || 200; if (o.flight && clock < o.t) return;
  cam.dist = dist ?? (o.id === 'midway' ? 8000 : o.kind === 'place' && !o.flight ? 60000 : clamp(cam.dist, len * 1.6, len * (o.kind === 'plane' || o.flight ? 7 : 3)));
  cam.pitch = clamp(cam.pitch, o.id === 'midway' ? 24 : 6, o.id === 'midway' ? 40 : o.kind === 'place' && !o.flight ? 80 : 32); ui();
}
function detach() { if (!cam.on && !cam.look) return; const f = fleet(clock); cam.e = target.x - f[0]; cam.n = -target.z - f[1]; cam.up = target.y; cam.on = cam.look = null; ui(); }

function frame(ms) {
  requestAnimationFrame(frame); const dt = Math.min(.1, (ms - (frame.last ?? ms)) / 1000); frame.last = ms;
  if (playing) {
    if (telling()) { story += dt; if (story >= path.length) { story = path.length - .01; clock = path.clockAt(story); silence(); } else clock = path.clockAt(story); }
    else { clock += dt * rate; if (clock >= END) { clock = END; playing = false; ui(); } }
  }
  move(dt); pace(dt);
  if (mode === 'story' && (nudge.yaw || nudge.pitch || nudge.zoom !== 1) && settled(path.shotAt(story))) release();
  const title = !$('start').hidden;
  if (title) { clock = at(4, 25, 40); lookAt('akagi', clock, target); }
  let v = title ? { x: target.x, y: target.y + 38, z: target.z, yaw: 130 + 318 + (calm ? 0 : ms / 1000 * .5), pitch: 7, dist: 300 * Math.max(1, 1.5 / camera.aspect) }
    : mode === 'story' ? storyView(clock) : freeView(clock);
  if (blend) {
    blend.k += dt / blend.time; const k = smooth(Math.min(1, blend.k)), a = blend.from;
    v = between(a, v, k);
    if (blend.k >= 1) blend = null;
  }
  // Every force is always there and moving. The story's own camera brings them onto the map as it mentions them; the
  // moment the viewer takes the camera, the map shows them all.
  const own = mode !== 'story' || nudge.yaw || nudge.pitch || nudge.zoom !== 1; open = clamp(open + (own ? dt : -dt) * 2.5, 0, 1);
  place(v); mapView(dt); const s = telling() && !title ? path.shotAt(story) : null, on = labels === 0 || labels === 3;
  update(clock, camera, v.dist, ms / 1000, map); renderClouds(renderer); renderer.render(scene, camera);
  sym.draw(clock, camera, mode === 'story' ? null : cam.on, { tell: s?.tell && path.idAt(story) === s.tell, map, names: on || labels === 1 ? 1 : 0, symbols: on || labels === 2 ? 1 : 0, near: labels < 2 ? 1 : 0, bare: title, seen: w => Math.max(open, path.seen(w, story)), words: s && !clean ? words() : null, plan: s?.search ? clamp((story - s.at) / 2, 0, 1) : s?.glide && s.prev.search ? clamp(1 - (story - s.at) / 1.5, 0, 1) : 0 }); tick();
}

// Names or map? Once the nearest ship would look shorter than `symbolsAt` pixels, the view turns into a
// map with symbols and grid lines. A little slack each way stops it flickering at the edge.
let map = 0, isMap = false, symbolsAt = 14, lastPx = 0;
function mapView(dt) {
  const px = sym.sizeOnScreen(clock, camera); isMap = px < symbolsAt * (isMap ? 1.08 : 1);
  if (Math.abs(Math.log(px / (lastPx || px))) > .7) map = +isMap; lastPx = px;           // a cut: no fade
  map = clamp(map + (isMap ? dt : -dt) * 2, 0, 1);
}

// ---- Hands on ------------------------------------------------------------
const keys = new Set(), pts = new Map(); let moved = 0, pinch = 0, slid = [0, 0];
// Any touch takes the camera from the story: it stays on the ship, planes or place it was watching, and the story
// carries on in the subtitles until the viewer joins it again. Touched on its way somewhere, it arrives first.
function swing(y, p) { if (mode === 'story') { nudge.yaw += y; nudge.pitch += p; } else { cam.yaw += y; cam.pitch = clamp(cam.pitch + p, -4, 89); } }
const canvas = $('view');
canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 1) moved = 0; pinch = 0; slid = [0, 0]; });
canvas.addEventListener('pointermove', e => {
  const o = pts.get(e.pointerId);
  if (!o) { canvas.style.cursor = e.pointerType === 'mouse' && sym.hitAt(e.clientX, e.clientY) ? 'pointer' : ''; return; }
  const dx = e.clientX - o[0], dy = e.clientY - o[1]; pts.set(e.pointerId, [e.clientX, e.clientY]); moved += Math.abs(dx) + Math.abs(dy);
  if (moved < 6) return;
  if (pts.size === 2) {
    const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoom(pinch / d); pinch = d; if (mode === 'story') { slid[0] += dx / 2; slid[1] += dy / 2; if (Math.hypot(...slid) > 60) pan(dx / 2, dy / 2); } else pan(dx / 2, dy / 2, 14);
  } else if (e.buttons & 2 || e.shiftKey) pan(dx, dy); else swing(dx * .28, dy * .22);
});
const up = e => {
  if (pts.has(e.pointerId) && moved < 6 && pts.size === 1 && e.type === 'pointerup' && clean) showControls();
  else if (pts.has(e.pointerId) && moved < 6 && pts.size === 1 && e.type === 'pointerup') { const o = sym.hitAt(e.clientX, e.clientY); if (o) follow(o); else if (labels === 3) hideControls(); }
  pts.delete(e.pointerId); pinch = 0;
};
canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
canvas.addEventListener('contextmenu', e => e.preventDefault());
canvas.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(clamp(e.deltaY, -120, 120) * .0016)); }, { passive: false });
function zoom(k) { if (mode === 'story') { nudge.zoom *= k; return; } blend = null; cam.dist = clamp(cam.dist * k, cam.on?.len ? cam.on.len * .9 : 20, 1.2e7); }
function pan(dx, dy, slack = 0) {
  release(); if (slack && Math.hypot(dx, dy) < 1 && cam.on) return; detach(); const k = cam.dist / innerHeight * .85, y = cam.yaw * D;
  cam.e += (dx * Math.cos(y) - dy * Math.sin(y)) * k; cam.n += (-dx * Math.sin(y) - dy * Math.cos(y)) * k;
}
function move(dt) {
  if (!keys.size) return; const on = c => keys.has(c) ? 1 : 0, v = cam.dist * .7 * dt, y = cam.yaw * D;
  const f = on('KeyW') - on('KeyS'), r = on('KeyD') - on('KeyA'), u = on('KeyE') - on('KeyQ');
  if (f || r || u) { release(); detach(); cam.e += (-Math.sin(y) * f - Math.cos(y) * r) * v; cam.n += (-Math.cos(y) * f + Math.sin(y) * r) * v; cam.up = clamp(cam.up + u * v * .6, 0, 9000); }
  const a = on('ArrowRight') - on('ArrowLeft'), b = on('ArrowUp') - on('ArrowDown');
  if (a || b) swing(-a * 60 * dt, b * 40 * dt);
  const z = on('Equal') - on('Minus'); if (z) zoom(Math.exp(-z * 1.6 * dt));
}
addEventListener('keydown', e => {
  if (e.target.closest?.('select,input,dialog') || e.metaKey || e.ctrlKey) return;
  if (e.code === 'Space') { if (e.target.tagName === 'BUTTON') return; e.preventDefault(); toggle(); } else if (e.code === 'KeyJ') rewind(); else if (e.code === 'KeyL' && !e.repeat) $('labels').click(); else if (e.code === 'Escape' && clean) showControls(); else keys.add(e.code);
});
addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => keys.clear());

// ---- Controls ------------------------------------------------------------
const time = (t, s) => { const h = t / 3600 | 0, m = t / 60 % 60 | 0; return `${h}:${String(m).padStart(2, '0')}${s ? ':' + String(t % 60 | 0).padStart(2, '0') : ''}`; };
function toggle() { if (!$('start').hidden) clock = path.clockAt(story); if (!playing && clock >= END) clock = START; playing = !playing; $('start').hidden = true; ui(); }
$('rewind').onclick = rewind; $('play').onclick = toggle; $('begin').onclick = toggle;
$('explore').onclick = () => { $('start').hidden = true; silence(); clock = at(4, 25, 40); playing = true; startBlend(); Object.assign(cam, { on: find('akagi'), look: null, yaw: 20, pitch: 12, dist: 520 }); ui(); };
$('bar').min = START; $('bar').max = END;
const jump = t => { if (telling()) { story = clamp(path.storyAtClock(t), 0, path.length - .02); clock = path.clockAt(story); } else clock = t; }; // while the story plays, the time bar moves through the story
$('bar').oninput = e => { jump(+e.target.value); ui(); };
$('rate').onchange = e => {
  const v = e.target.value; $('start').hidden = true; playing = true;
  if (v === 'story' || v === 'long') { usePath(v === 'long' ? LONG : SHORT); if (!telling()) rejoin(path.storyAtClock(clock), true); }
  else if (v === '1') { usePath(REAL); if (!telling()) rejoin(path.storyAtClock(clock), true); } else { silence(); rate = +v; } ui();
};
$('beginReal').onclick = () => { path = REAL; toggle(); }; $('beginLong').onclick = () => { path = LONG; toggle(); };
for (const [id, p, l] of [['begin', SHORT, 'Play the story'], ['beginLong', LONG, 'Play the full story']]) $(id).textContent = `${l} (${Math.round(p.length / 60)} minutes)`;
$('tune').oninput = e => { symbolsAt = +e.target.value; put('tuned', symbolsAt); };
// One button, four views: 0 names up close and symbols with names on the map, 1 names only,
// 2 symbols only (on the map), 3 just the scene, with symbols and names on the map. In the last one the controls fade away too, and a tap brings them back.
const VIEWS = ['Labels: both', 'Labels: names', 'Labels: symbols', 'Labels: far only'];
$('labels').onclick = () => { labels = (labels + 1) % 4; if (labels < 3) showControls(); else hideSoon(1200); ui(); };
let hideTimer = 0;
function hideSoon(ms = 4000) { clearTimeout(hideTimer); if (labels === 3) hideTimer = setTimeout(hideControls, ms); }
function hideControls() {
  if (labels !== 3 || !$('start').hidden || $('info').open) return;
  clearTimeout(hideTimer); clean = true; if ($('foot').contains(document.activeElement)) canvas.focus();
  if (!hideControls.told) { hideControls.told = true; $('hint').hidden = false; setTimeout(() => { $('hint').hidden = true; }, 3000); } ui();
}
function showControls() { clean = false; $('hint').hidden = true; ui(); hideSoon(); }
for (const e of ['pointerdown', 'pointermove', 'input', 'focusin']) $('foot').addEventListener(e, () => hideSoon());
const ended = () => leftAt > path.length - 1;
$('left').onclick = () => mode === 'loose' ? guided() : rejoin(ended() ? 0 : path.storyAtClock(clock)); $('now').onclick = () => rejoin(leftAt);
$('about').onclick = () => $('info').showModal(); $('close').onclick = () => $('info').close();
const group = (l, a) => `<optgroup label="${l}">${a.map(([v, n]) => `<option value="${v}">${n}</option>`).join('')}</optgroup>`;
const lead = (id, what) => [id, `${find(id).name}, ${what}`];
$('go').innerHTML = '<option value="">Go to…</option>' + group('Views', [['fleet', 'The whole fleet'], ['map', 'The wide map'], ['subs', 'The whole operation'], ['midway', 'Midway']])
  + group('Ships', ships.map(s => [s.id, `${s.name.replace(' (unidentified)', '')}, ${s.invented ? 'location estimated' : s.type}`]))
  + group('American ships', usShips.filter(s => s.type === 'carrier').map(s => [s.id, `${s.name}, carrier`]))
  + group('Strike leaders', ['hiryu-b', 'akagi-f', 'akagi-b', 'kaga-f', 'kaga-b', 'hiryu-f', 'soryu-f', 'soryu-b'].map(u => lead(u + '-0', find(u).name)))
  + group('Patrol', ['akagi', 'hiryu', 'kaga', 'soryu'].map(s => lead(s + '-p-0', find(s).name)))
  + group('Search planes', [['akagi-s-0', 'Akagi search plane'], ['kaga-s-0', 'Kaga search plane'], ...planes.filter(p => p.scout).map(p => [p.id, p.name])]);
$('go').onchange = e => {
  const v = e.target.value; e.target.value = ''; if (!v) return; $('start').hidden = true;
  if (v === 'fleet' || v === 'map' || v === 'subs') { release(null); startBlend(); detach(); Object.assign(cam, v === 'fleet' ? { on: null, e: 1000, n: 5000, up: 0, dist: 42000 * Math.max(1, 1.1 / camera.aspect), pitch: 52 } : v === 'subs' ? { on: null, e: -1250000, n: -100000, up: 0, dist: 4900000 * Math.min(2.4, Math.max(1, 1.5 / camera.aspect)), pitch: 87, yaw: 180 } : { on: null, e: 195000, n: -130000, up: 0, dist: 950000 * Math.min(2, Math.max(1, 1.15 / camera.aspect)), pitch: 84, yaw: 180 }); ui(); }
  else { const o = find(v); follow(o, v === 'midway' ? undefined : o.kind === 'plane' ? o.len * 5 : o.len * 2); }
  canvas.focus();
};
$('marks').innerHTML = EVENTS.map(e => `<button style="left:${(e.t - START) / (END - START) * 100}%" data-t="${e.t}" title="${time(e.t)}  ${e.text} (${e.rating})" aria-label="Go to ${time(e.t)}, ${e.text}"></button>`).join('');
$('marks').onclick = e => { const t = e.target.dataset.t; if (t) { jump(Math.max(START, +t - 5)); playing = true; $('start').hidden = true; ui(); } };

function ui() {
  const free = mode !== 'story', off = !telling(); document.body.dataset.mode = mode;
  $('left').textContent = !off ? 'Follow the story' : ended() ? 'Watch again' : 'Tell the story from here'; $('now').hidden = !off || ended() || leftAt < 1;
  $('play').textContent = playing ? 'Pause' : 'Play'; $('back').hidden = !free || !$('start').hidden; $('rate').value = off ? (rate === 1 ? 'off' : rate) : path.whole ? 1 : path === LONG ? 'long' : 'story'; $('dev').hidden = clean || !$('start').hidden;
  document.body.classList.toggle('clean', clean); $('labels').textContent = VIEWS[labels]; $('caption').hidden = off || labels === 3 || !$('start').hidden; $('who').hidden = !free || labels === 3;
}
const put = (id, s) => { if (last[id] !== s) { last[id] = s; $(id).textContent = s; } };
function tick() {
  put('clock', time(clock, true)); $('bar').value = clock; $('bar').style.setProperty('--p', (clock - START) / (END - START) * 100 + '%');
  if (telling()) { const l = path.lineAt(story), s = path.shotAt(story); put('say', l);
    put('line', l ? path.idAt(story) : s.quiet ? 'quiet shot' : s.glide ? `${s.part}, camera move` : `${s.part}, silence`); put('note', l ? (s.rate ? `Shown at ${Math.round(s.rate)} times speed. ` : '') + (s.note ?? '') : s.glide && s.rate > 2 ? 'The clock runs ahead to the next scene' : ''); if (mode === 'story') return; }
  const o = cam.on; if (!o) { const u = typeof cam.look === 'string' && cam.look.endsWith('*') && find(cam.look.slice(0, -1)); put('name', u ? u.name : 'Your camera'); put('detail', 'Tap any ship, plane or symbol to follow it'); return; }
  put('name', o.name); let d = o.type ? { pby: 'PBY Catalina flying boat', b17: 'B-17 bomber', sbd: 'SBD Dauntless dive bomber' }[o.type] ?? TYPES[o.type]?.name ?? (o.us ? 'American ' + o.type : o.type[0].toUpperCase() + o.type.slice(1)) : o.note ?? '';
  if (o.kind === 'plane') { pose(o, clock, P);
    d += airborne(o, clock) ? `, ${o.unit.scout ? '' : o.unit.name + ', '}${Math.round((P.speed ?? 0) / KNOT / 5) * 5} knots, ${Math.round(P.y / 10) * 10} m up` : `, ${o.scout ? 'aboard ' + o.ship.name : 'on ' + o.ship.name + '’s deck'}, leaves at ${time(o.launch)}`; }
  if (o.invented) d += o.us ? ', location estimated' : ', location estimated. Her name isn’t known either';
  put('detail', d);
}
window.fog = { lock() { lock = true; quality = 0; resize(); }, get quality() { return quality; }, seek(s) { mode = 'story'; blend = null; calmDown(); story = s; clock = path.clockAt(s); playing = false; $('start').hidden = true; ui(); }, get mode() { return mode; }, get nudge() { return nudge; }, look(o, t) { silence(); blend = null; clock = t; playing = false; $('start').hidden = true; Object.assign(cam, { on: null, look: null }, o, o.on ? { on: find(o.on) } : {}); ui(); }, real(on) { path = on ? REAL : SHORT; }, use(v) { path = { SHORT, LONG, REAL }[v]; }, get path() { return path; }, set symbolsAt(n) { symbolsAt = n; }, set labels(n) { labels = n; ui(); } };
ui(); requestAnimationFrame(frame);
