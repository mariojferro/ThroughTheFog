import * as THREE from 'three';
import { scene, update, renderClouds, resizeClouds, setPixels } from './scene.js';
import { find, fleet, pose, ships, planes, airborne, TYPES } from './sim.js';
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
const cam = { on: null, e: 0, n: 0, up: 0, yaw: 180, pitch: 60, dist: 40000 }; // free camera; e and n move with the fleet
const nudge = { yaw: 0, pitch: 0, zoom: 1, easing: false }; let lastShot = null; // how far the viewer has swung or zoomed the story's own camera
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

const fleetMid = (t, out) => { const f = fleet(t); return out.set(f[0] + 1000, 0, -f[1] - 5000); };
function lookAt(look, t, out) { // returns the heading of what is being watched
  if (look === 'fleet' || look === 'groups') { fleetMid(t, out); if (look === 'groups') out.z += 3800; return 0; } // groups: the fleet, with room for the planes circling south of it
  if (typeof look === 'string' && look.endsWith('*')) { // a whole squadron: its middle, and its leader's heading
    const u = find(look.slice(0, -1)); let x = 0, y = 0, z = 0; for (const p of u.planes) { pose(p, t, P); x += P.x; y += P.y; z += P.z; }
    const n = u.planes.length; pose(u.planes[0], t, P); out.set(x / n, y / n, z / n); return P.heading / D;
  }
  if (Array.isArray(look)) { out.set(look[0], 0, -look[1]); return 0; }
  const o = find(look); pose(o, t, P); out.set(P.x, P.y + (o.deck ? 12 : o.kind === 'ship' ? 6 : 1.5), P.z); return P.heading / D;
}
const mix = (v, k) => Array.isArray(v) ? lerp(v[0], v[1], k) : v;
const smooth = k => k * k * (3 - 2 * k);
const A = new THREE.Vector3();
function storyView(t) {
  const s = path.shotAt(story), k = smooth(clamp((story - s.at) / s.dur, 0, 1)), wide = Math.max(1, 1.15 / camera.aspect);
  let d = Array.isArray(s.dist) ? Math.exp(lerp(Math.log(s.dist[0]), Math.log(s.dist[1]), k)) : s.dist;
  const f = !s.from ? 1 : Math.abs(Math.log(s.dist[1] / s.dist[0])) < 1 ? k : (d - s.dist[0]) / (s.dist[1] - s.dist[0]); // slide across in step with the zoom
  if (s.from) lookAt(s.from, t, A); const h = lookAt(s.look, t, target); if (s.from) target.lerpVectors(A, target, f);
  const back = (dist, w) => dist > 5000 ? Math.min(wide * (w ? 1.25 : 1), w ?? 2.3) : Math.min(wide, 1.35); // stand further back on a narrow screen
  d *= s.from ? lerp(back(s.dist[0], s.wasWide), back(s.dist[1], s.wide), k) : back(d, s.wide);
  if (s !== lastShot) { // a new subject starts from the story's own angle: at once after a cut, gently in a move
    if (lastShot && String(s.look) !== String(lastShot.look)) { if (s.from) nudge.easing = true; else Object.assign(nudge, { yaw: 0, pitch: 0, zoom: 1, easing: false }); } lastShot = s;
  }
  const o = typeof s.look === 'string' && !/^(fleet|groups)$|\*$/.test(s.look) ? find(s.look) : null, least = Math.min(d, o ? o.len * .9 : 300);
  nudge.zoom = clamp(nudge.zoom, least / d, Math.max(1, 1.2e7 / d)); const pitch = mix(s.pitch, k); nudge.pitch = clamp(nudge.pitch, -4 - pitch, 89 - pitch);
  return { x: target.x, y: target.y, z: target.z, yaw: mix(s.yaw, k) + (s.rel ? h : 0) + nudge.yaw, pitch: pitch + nudge.pitch, dist: d * nudge.zoom };
}
function freeView(t) {
  if (cam.on) { const o = cam.on; pose(o, t, P); target.set(P.x, P.y + (o.deck ? 12 : o.kind === 'ship' ? 6 : 1.5), P.z); }
  else { const f = fleet(t); target.set(cam.e + f[0], cam.up, -cam.n - f[1]); }
  return { x: target.x, y: target.y, z: target.z, yaw: cam.yaw, pitch: cam.pitch, dist: cam.dist };
}
let view = null;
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
function release(follow) { // the viewer takes the camera; the story goes on
  if (mode !== 'story') return;
  mode = 'loose'; blend = null;
  const s = path.shotAt(story), v = view ?? storyView(clock), f = fleet(clock);
  cam.on = typeof s.look === 'string' && !/^(fleet|groups)$|\*$/.test(s.look) ? find(s.look) : null; if (follow !== undefined) cam.on = follow;
  Object.assign(cam, { yaw: v.yaw, pitch: v.pitch, dist: v.dist, e: v.x - f[0], n: -v.z - f[1], up: v.y });
  ui();
}
function silence() { if (!telling()) return; release(); leftAt = story; mode = 'free'; rate = 1; ui(); } // stop the story, keep the clock
function calmDown() { Object.assign(nudge, { yaw: 0, pitch: 0, zoom: 1, easing: false }); }
function rejoin(s, keepCamera) { startBlend(); calmDown(); mode = keepCamera ? 'loose' : 'story'; if (keepCamera) blend = null; story = clamp(s, 0, path.length - .02); clock = path.clockAt(story); playing = true; ui(); }
function guided() { startBlend(); calmDown(); mode = 'story'; ui(); }
function usePath(p) { // switch versions, staying at the same moment
  if (p === path) return; const was = path.clockAt(leftAt), now = clock; path = p; leftAt = path.storyAtClock(was); if (telling()) { story = clamp(path.storyAtClock(now), 0, path.length - .02); clock = path.clockAt(story); if (mode === 'story') startBlend(); }
}
function startBlend() { if (view && !calm) blend = { from: { ...view }, k: 0 }; }
function follow(o, dist) {
  release(o); startBlend(); cam.on = o; const len = o.len || 200;
  cam.dist = dist ?? (o.kind === 'place' ? 60000 : clamp(cam.dist, len * 1.6, len * (o.kind === 'plane' ? 7 : 3)));
  cam.pitch = clamp(cam.pitch, 6, o.kind === 'place' ? 80 : 32); ui();
}
function detach() { if (!cam.on) return; const f = fleet(clock); cam.e = target.x - f[0]; cam.n = -target.z - f[1]; cam.up = target.y; cam.on = null; ui(); }

function frame(ms) {
  requestAnimationFrame(frame); const dt = Math.min(.1, (ms - (frame.last ?? ms)) / 1000); frame.last = ms;
  if (playing) {
    if (telling()) { story += dt; if (story >= path.length) { story = path.length - .01; clock = path.clockAt(story); silence(); } else clock = path.clockAt(story); }
    else { clock += dt * rate; if (clock >= END) { clock = END; playing = false; ui(); } }
  }
  move(dt); pace(dt);
  if (nudge.easing) { const k = Math.exp(-dt * 1.5); nudge.yaw *= k; nudge.pitch *= k; nudge.zoom **= k; if (Math.abs(nudge.yaw) + Math.abs(nudge.pitch) < .1 && Math.abs(Math.log(nudge.zoom)) < .01) calmDown(); }
  const title = !$('start').hidden;
  if (title) { clock = at(4, 25, 40); lookAt('akagi', clock, target); }
  let v = title ? { x: target.x, y: target.y + 38, z: target.z, yaw: 130 + 318 + (calm ? 0 : ms / 1000 * .5), pitch: 7, dist: 300 * Math.max(1, 1.5 / camera.aspect) }
    : mode === 'story' ? storyView(clock) : freeView(clock);
  if (blend) {
    blend.k += dt / 1.5; const k = smooth(Math.min(1, blend.k)), a = blend.from, dy = ((v.yaw - a.yaw + 540) % 360 + 360) % 360 - 180;
    v = { x: lerp(a.x, v.x, k), y: lerp(a.y, v.y, k), z: lerp(a.z, v.z, k), yaw: a.yaw + dy * k, pitch: lerp(a.pitch, v.pitch, k), dist: Math.exp(lerp(Math.log(a.dist), Math.log(v.dist), k)) };
    if (blend.k >= 1) blend = null;
  }
  place(v); mapView(dt); const s = telling() && !title ? path.shotAt(story) : null, on = labels === 0 || labels === 3;
  update(clock, camera, v.dist, ms / 1000, map); renderClouds(renderer); renderer.render(scene, camera);
  sym.draw(clock, camera, mode === 'story' ? null : cam.on, { map, names: on || labels === 1 ? 1 : 0, symbols: on || labels === 2 ? 1 : 0, near: labels < 2 ? 1 : 0, bare: title, seen: mode === 'story' ? w => path.seen(w, story) : () => 1, words: s && !clean ? words() : null, plan: s?.search ? clamp((story - s.at) / 2, 0, 1) : 0 }); tick();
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
// Swinging round and zooming work on the story's own camera, which goes on following the story.
// Sliding away, flying, or picking something else to watch lets go of it.
function swing(y, p) { if (mode === 'story') { nudge.easing = false; nudge.yaw += y; nudge.pitch += p; } else { cam.yaw += y; cam.pitch = clamp(cam.pitch + p, -4, 89); } }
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
function zoom(k) { if (mode === 'story') { nudge.easing = false; nudge.zoom *= k; return; } blend = null; cam.dist = clamp(cam.dist * k, cam.on?.len ? cam.on.len * .9 : 20, 1.2e7); }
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
  if (e.code === 'Space') { if (e.target.tagName === 'BUTTON') return; e.preventDefault(); toggle(); } else if (e.code === 'KeyL' && !e.repeat) $('labels').click(); else if (e.code === 'Escape' && clean) showControls(); else keys.add(e.code);
});
addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => keys.clear());

// ---- Controls ------------------------------------------------------------
const time = (t, s) => { const h = t / 3600 | 0, m = t / 60 % 60 | 0; return `${h}:${String(m).padStart(2, '0')}${s ? ':' + String(t % 60 | 0).padStart(2, '0') : ''}`; };
function toggle() { if (!$('start').hidden) clock = path.clockAt(story); if (!playing && clock >= END) clock = START; playing = !playing; $('start').hidden = true; ui(); }
$('play').onclick = toggle; $('begin').onclick = toggle;
$('explore').onclick = () => { $('start').hidden = true; silence(); clock = at(4, 25, 40); playing = true; startBlend(); Object.assign(cam, { on: find('akagi'), yaw: 20, pitch: 12, dist: 520 }); ui(); };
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
$('go').innerHTML = '<option value="">Go to…</option>' + group('Views', [['fleet', 'The whole fleet'], ['map', 'The wide map'], ['subs', 'The whole operation']])
  + group('Ships', ships.map(s => [s.id, `${s.name.replace(' (unidentified)', '')}, ${s.invented ? 'position invented' : s.type}`]))
  + group('Strike leaders', ['hiryu-b', 'akagi-f', 'akagi-b', 'kaga-f', 'kaga-b', 'hiryu-f', 'soryu-f', 'soryu-b'].map(u => lead(u + '-0', find(u).name)))
  + group('Patrol', ['akagi', 'hiryu', 'kaga', 'soryu'].map(s => lead(s + '-p-0', find(s).name)))
  + group('Search planes', [['akagi-s-0', 'Akagi search plane'], ['kaga-s-0', 'Kaga search plane'], ...planes.filter(p => p.scout).map(p => [p.id, p.name])]);
$('go').onchange = e => {
  const v = e.target.value; e.target.value = ''; if (!v) return; $('start').hidden = true;
  if (v === 'fleet' || v === 'map' || v === 'subs') { release(null); startBlend(); detach(); Object.assign(cam, v === 'fleet' ? { on: null, e: 1000, n: 5000, up: 0, dist: 42000 * Math.max(1, 1.1 / camera.aspect), pitch: 52 } : v === 'subs' ? { on: null, e: -1250000, n: -100000, up: 0, dist: 4900000 * Math.min(2.4, Math.max(1, 1.5 / camera.aspect)), pitch: 87, yaw: 180 } : { on: null, e: 195000, n: -130000, up: 0, dist: 950000 * Math.min(2, Math.max(1, 1.15 / camera.aspect)), pitch: 84, yaw: 180 }); ui(); }
  else { const o = find(v); follow(o, o.kind === 'plane' ? o.len * 5 : o.len * 2); }
  canvas.focus();
};
$('marks').innerHTML = EVENTS.map(e => `<button style="left:${(e.t - START) / (END - START) * 100}%" data-t="${e.t}" title="${time(e.t)}  ${e.text} (${e.rating})" aria-label="Go to ${time(e.t)}, ${e.text}"></button>`).join('');
$('marks').onclick = e => { const t = e.target.dataset.t; if (t) { jump(Math.max(START, +t - 5)); playing = true; $('start').hidden = true; ui(); } };

function ui() {
  const free = mode !== 'story', off = !telling(); document.body.dataset.mode = mode;
  $('left').textContent = !off ? 'Back to the story’s camera' : ended() ? 'Watch again' : 'Tell the story from here'; $('now').hidden = !off || ended() || leftAt < 1;
  $('play').textContent = playing ? 'Pause' : 'Play'; $('back').hidden = !free || !$('start').hidden; $('rate').value = off ? (rate === 1 ? 'off' : rate) : path.whole ? 1 : path === LONG ? 'long' : 'story'; $('dev').hidden = clean || !$('start').hidden;
  document.body.classList.toggle('clean', clean); $('labels').textContent = VIEWS[labels]; $('caption').hidden = off || labels === 3 || !$('start').hidden; $('who').hidden = !free || labels === 3;
}
const put = (id, s) => { if (last[id] !== s) { last[id] = s; $(id).textContent = s; } };
function tick() {
  put('clock', time(clock, true)); $('bar').value = clock; $('bar').style.setProperty('--p', (clock - START) / (END - START) * 100 + '%');
  if (telling()) { const l = path.lineAt(story), s = path.shotAt(story); put('say', l);
    put('line', l ? path.idAt(story) : s.quiet ? 'quiet shot' : `${s.part}, silence`); put('note', l ? (s.rate ? `Shown at ${Math.round(s.rate)} times speed. ` : '') + (s.note ?? '') : ''); if (mode === 'story') return; }
  const o = cam.on; if (!o) { put('name', 'Free camera'); put('detail', 'Tap any ship, plane or symbol to follow it'); return; }
  put('name', o.name); let d = o.type ? TYPES[o.type]?.name ?? o.type[0].toUpperCase() + o.type.slice(1) : o.note ?? '';
  if (o.kind === 'plane') { pose(o, clock, P);
    d += airborne(o, clock) ? `, ${o.unit.scout ? '' : o.unit.name + ', '}${Math.round((P.speed ?? 0) / KNOT / 5) * 5} knots, ${Math.round(P.y / 10) * 10} m up` : `, ${o.scout ? 'aboard ' + o.ship.name : 'on ' + o.ship.name + '’s deck'}, leaves at ${time(o.launch)}`; }
  if (o.invented) d += ', position invented. Her name isn’t known either';
  put('detail', d);
}
window.fog = { lock() { lock = true; quality = 0; resize(); }, get quality() { return quality; }, seek(s) { mode = 'story'; blend = null; calmDown(); story = s; clock = path.clockAt(s); playing = false; $('start').hidden = true; ui(); }, get mode() { return mode; }, get nudge() { return nudge; }, look(o, t) { silence(); blend = null; clock = t; playing = false; $('start').hidden = true; Object.assign(cam, { on: null }, o, o.on ? { on: find(o.on) } : {}); ui(); }, real(on) { path = on ? REAL : SHORT; }, use(v) { path = { SHORT, LONG, REAL }[v]; }, get path() { return path; }, set symbolsAt(n) { symbolsAt = n; }, set labels(n) { labels = n; ui(); } };
ui(); requestAnimationFrame(frame);
