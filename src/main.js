import * as THREE from 'three';
import { scene, update, renderClouds, resizeClouds, setPixels } from './scene.js';
import { find, fleet, pose, ships, planes, airborne, TYPES } from './sim.js';
import * as sym from './symbols.js';
import { SHOTS, LENGTH, shotAt, clockAt, lineAt, storyAtClock } from './story.js';
import { START, END, EVENTS, KNOT, at } from './data.js';

const $ = id => document.getElementById(id), D = Math.PI / 180, clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: true, powerPreference: 'high-performance' });
const camera = new THREE.PerspectiveCamera(45, 1, 1, 4e6);

// ---- State ---------------------------------------------------------------
let mode = 'story', playing = false, rate = 1, story = 0, leftAt = 0, clock = clockAt(0), labels = 0, clean = false, blend = null;
const cam = { on: null, e: 0, n: 0, up: 0, yaw: 180, pitch: 60, dist: 40000 }; // free camera; e and n move with the fleet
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
  if (look === 'fleet') { fleetMid(t, out); return 0; }
  if (Array.isArray(look)) { out.set(look[0], 0, -look[1]); return 0; }
  const o = find(look); pose(o, t, P); out.set(P.x, P.y + (o.deck ? 12 : o.kind === 'ship' ? 6 : 1.5), P.z); return P.heading / D;
}
const mix = (v, k) => Array.isArray(v) ? lerp(v[0], v[1], k) : v;
const smooth = k => k * k * (3 - 2 * k);
const A = new THREE.Vector3();
function storyView(t) {
  const s = shotAt(story), k = smooth(clamp((story - s.at) / s.dur, 0, 1)), wide = Math.max(1, 1.15 / camera.aspect);
  let d = Array.isArray(s.dist) ? Math.exp(lerp(Math.log(s.dist[0]), Math.log(s.dist[1]), k)) : s.dist;
  const f = s.from ? (d - s.dist[0]) / (s.dist[1] - s.dist[0]) : 1; // slide across in step with the zoom
  if (s.from) lookAt(s.from, t, A); const h = lookAt(s.look, t, target); if (s.from) target.lerpVectors(A, target, f);
  if (d > 5000) d *= Math.min(wide, 2.3); else d *= Math.min(wide, 1.35);
  return { x: target.x, y: target.y, z: target.z, yaw: mix(s.yaw, k) + (s.rel ? h : 0), pitch: mix(s.pitch, k), dist: d };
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
function release(follow) {
  if (mode === 'free') return;
  leftAt = story; mode = 'free'; rate = 1; blend = null;
  const s = shotAt(story), v = view ?? storyView(clock), f = fleet(clock);
  cam.on = typeof s.look === 'string' && s.look !== 'fleet' ? find(s.look) : null; if (follow !== undefined) cam.on = follow;
  Object.assign(cam, { yaw: v.yaw, pitch: v.pitch, dist: v.dist, e: v.x - f[0], n: -v.z - f[1], up: v.y });
  ui();
}
function rejoin(s) { startBlend(); mode = 'story'; story = clamp(s, 0, LENGTH - .02); clock = clockAt(story); playing = true; ui(); }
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
    if (mode === 'story') { story += dt; if (story >= LENGTH) { story = LENGTH - .01; clock = clockAt(story); release(null); } else clock = clockAt(story); }
    else { clock += dt * rate; if (clock >= END) { clock = END; playing = false; ui(); } }
  }
  move(dt); pace(dt);
  const title = !$('start').hidden;
  if (title) { clock = at(4, 25, 40); lookAt('akagi', clock, target); }
  let v = title ? { x: target.x, y: target.y + 38, z: target.z, yaw: 130 + 318 + (calm ? 0 : ms / 1000 * .5), pitch: 7, dist: 300 * Math.max(1, 1.5 / camera.aspect) }
    : mode === 'story' ? storyView(clock) : freeView(clock);
  if (blend) {
    blend.k += dt / 1.5; const k = smooth(Math.min(1, blend.k)), a = blend.from, dy = ((v.yaw - a.yaw + 540) % 360 + 360) % 360 - 180;
    v = { x: lerp(a.x, v.x, k), y: lerp(a.y, v.y, k), z: lerp(a.z, v.z, k), yaw: a.yaw + dy * k, pitch: lerp(a.pitch, v.pitch, k), dist: Math.exp(lerp(Math.log(a.dist), Math.log(v.dist), k)) };
    if (blend.k >= 1) blend = null;
  }
  place(v); const strength = overlay(v.dist, dt); update(clock, camera, v.dist, ms / 1000, strength); renderClouds(renderer); renderer.render(scene, camera);
  sym.draw(clock, camera, mode === 'free' ? cam.on : null, strength, labels !== 1, title, mode === 'story' ? shotAt(story).hide : null, mode === 'story' && !title && !clean ? words() : null); tick();
}

// How strongly to draw symbols, names and grid. In the clean view that's nothing up close,
// fading in once what you're watching is too small to make out.
let shown = 1;
function overlay(dist, dt) {
  const look = mode === 'story' ? shotAt(story).look : cam.on, o = typeof look === 'string' ? find(look) : look;
  const from = o?.kind === 'plane' ? 1200 : 6000;
  const want = labels < 2 ? 1 : smooth(clamp(Math.log(dist / from) / Math.log(1.8), 0, 1));
  shown += (want - shown) * Math.min(1, dt * 6); if (Math.abs(want - shown) < .004) shown = want; return shown;
}

// ---- Hands on ------------------------------------------------------------
const keys = new Set(), pts = new Map(); let moved = 0, pinch = 0;
const canvas = $('view');
canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 1) moved = 0; pinch = 0; });
canvas.addEventListener('pointermove', e => {
  const o = pts.get(e.pointerId);
  if (!o) { canvas.style.cursor = e.pointerType === 'mouse' && sym.hitAt(e.clientX, e.clientY) ? 'pointer' : ''; return; }
  const dx = e.clientX - o[0], dy = e.clientY - o[1]; pts.set(e.pointerId, [e.clientX, e.clientY]); moved += Math.abs(dx) + Math.abs(dy);
  if (moved < 6) return; release();
  if (pts.size === 2) {
    const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoom(pinch / d); pinch = d; pan(dx / 2, dy / 2, 14);
  } else if (e.buttons & 2 || e.shiftKey) pan(dx, dy); else { cam.yaw += dx * .28; cam.pitch = clamp(cam.pitch + dy * .22, -4, 89); }
});
const up = e => {
  if (pts.has(e.pointerId) && moved < 6 && pts.size === 1 && e.type === 'pointerup' && clean) showControls();
  else if (pts.has(e.pointerId) && moved < 6 && pts.size === 1 && e.type === 'pointerup') { const o = sym.hitAt(e.clientX, e.clientY); if (o) follow(o); else if (labels === 2) hideControls(); }
  pts.delete(e.pointerId); pinch = 0;
};
canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
canvas.addEventListener('contextmenu', e => e.preventDefault());
canvas.addEventListener('wheel', e => { e.preventDefault(); release(); zoom(Math.exp(clamp(e.deltaY, -120, 120) * .0016)); }, { passive: false });
function zoom(k) { blend = null; cam.dist = clamp(cam.dist * k, cam.on?.len ? cam.on.len * .9 : 20, 1.6e6); }
function pan(dx, dy, slack = 0) {
  if (slack && Math.hypot(dx, dy) < 1 && cam.on) return; detach(); const k = cam.dist / innerHeight * .85, y = cam.yaw * D;
  cam.e += (dx * Math.cos(y) - dy * Math.sin(y)) * k; cam.n += (-dx * Math.sin(y) - dy * Math.cos(y)) * k;
}
function move(dt) {
  if (!keys.size) return; const on = c => keys.has(c) ? 1 : 0, v = cam.dist * .7 * dt, y = cam.yaw * D;
  const f = on('KeyW') - on('KeyS'), r = on('KeyD') - on('KeyA'), u = on('KeyE') - on('KeyQ');
  if (f || r || u) { release(); detach(); cam.e += (-Math.sin(y) * f - Math.cos(y) * r) * v; cam.n += (-Math.cos(y) * f + Math.sin(y) * r) * v; cam.up = clamp(cam.up + u * v * .6, 0, 9000); }
  const a = on('ArrowRight') - on('ArrowLeft'), b = on('ArrowUp') - on('ArrowDown');
  if (a || b) { release(); cam.yaw -= a * 60 * dt; cam.pitch = clamp(cam.pitch + b * 40 * dt, -4, 89); }
  const z = on('Equal') - on('Minus'); if (z) { release(); zoom(Math.exp(-z * 1.6 * dt)); }
}
addEventListener('keydown', e => {
  if (e.target.closest?.('select,input,dialog') || e.metaKey || e.ctrlKey) return;
  if (e.code === 'Space') { if (e.target.tagName === 'BUTTON') return; e.preventDefault(); toggle(); } else if (e.code === 'KeyL' && !e.repeat) $('labels').click(); else if (e.code === 'Escape' && clean) showControls(); else keys.add(e.code);
});
addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => keys.clear());

// ---- Controls ------------------------------------------------------------
const time = (t, s) => { const h = t / 3600 | 0, m = t / 60 % 60 | 0; return `${h}:${String(m).padStart(2, '0')}${s ? ':' + String(t % 60 | 0).padStart(2, '0') : ''}`; };
function toggle() { if (!$('start').hidden) clock = clockAt(story); if (!playing && clock >= END) clock = START; playing = !playing; $('start').hidden = true; ui(); }
$('play').onclick = toggle; $('begin').onclick = toggle;
$('explore').onclick = () => { $('start').hidden = true; release(null); clock = at(4, 25, 40); playing = true; startBlend(); Object.assign(cam, { on: find('akagi'), yaw: 20, pitch: 12, dist: 520 }); ui(); };
$('bar').min = START; $('bar').max = END;
$('bar').oninput = e => { const t = +e.target.value; release(); clock = t; ui(); };
$('rate').onchange = e => { release(); rate = +e.target.value; playing = true; ui(); };
// One button, three views: 0 symbols and names, 1 symbols only, 2 just the scene, with
// symbols and names returning when zoomed far out. In the last one the controls fade away too, and a tap brings them back.
const VIEWS = ['Labels: all', 'Labels: symbols', 'Labels: far only'];
$('labels').onclick = () => { labels = (labels + 1) % 3; if (labels < 2) showControls(); else hideSoon(1200); ui(); };
let hideTimer = 0;
function hideSoon(ms = 4000) { clearTimeout(hideTimer); if (labels === 2) hideTimer = setTimeout(hideControls, ms); }
function hideControls() {
  if (labels !== 2 || !$('start').hidden || $('info').open) return;
  clearTimeout(hideTimer); clean = true; if ($('foot').contains(document.activeElement)) canvas.focus();
  if (!hideControls.told) { hideControls.told = true; $('hint').hidden = false; setTimeout(() => { $('hint').hidden = true; }, 3000); } ui();
}
function showControls() { clean = false; $('hint').hidden = true; ui(); hideSoon(); }
for (const e of ['pointerdown', 'pointermove', 'input', 'focusin']) $('foot').addEventListener(e, () => hideSoon());
const ended = () => leftAt > LENGTH - 1;
$('left').onclick = () => rejoin(ended() ? 0 : leftAt); $('now').onclick = () => rejoin(storyAtClock(clock));
$('about').onclick = () => $('info').showModal(); $('close').onclick = () => $('info').close();
const group = (l, a) => `<optgroup label="${l}">${a.map(([v, n]) => `<option value="${v}">${n}</option>`).join('')}</optgroup>`;
const lead = (id, what) => [id, `${find(id).name}, ${what}`];
$('go').innerHTML = '<option value="">Go to…</option>' + group('Views', [['fleet', 'The whole fleet'], ['map', 'The wide map']])
  + group('Ships', ships.map(s => [s.id, `${s.name.replace(' (unidentified)', '')}, ${s.invented ? 'position invented' : s.type}`]))
  + group('Strike leaders', ['hiryu-b', 'akagi-f', 'akagi-b', 'kaga-f', 'kaga-b', 'hiryu-f', 'soryu-f', 'soryu-b'].map(u => lead(u + '-0', find(u).name)))
  + group('Patrol', ['akagi', 'hiryu', 'kaga', 'soryu'].map(s => lead(s + '-p-0', find(s).name)))
  + group('Search planes', [['akagi-s-0', 'Akagi search plane'], ['kaga-s-0', 'Kaga search plane'], ...planes.filter(p => p.scout).map(p => [p.id, p.name])]);
$('go').onchange = e => {
  const v = e.target.value; e.target.value = ''; if (!v) return; $('start').hidden = true;
  if (v === 'fleet' || v === 'map') { release(null); startBlend(); detach(); Object.assign(cam, v === 'fleet' ? { on: null, e: 1000, n: 5000, up: 0, dist: 42000 * Math.max(1, 1.1 / camera.aspect), pitch: 52 } : { on: null, e: 195000, n: -130000, up: 0, dist: 950000 * Math.min(2, Math.max(1, 1.15 / camera.aspect)), pitch: 84, yaw: 180 }); ui(); }
  else { const o = find(v); follow(o, o.kind === 'plane' ? o.len * 5 : o.len * 2); }
  canvas.focus();
};
$('marks').innerHTML = EVENTS.map(e => `<button style="left:${(e.t - START) / (END - START) * 100}%" data-t="${e.t}" title="${time(e.t)}  ${e.text} (${e.rating})" aria-label="Go to ${time(e.t)}, ${e.text}"></button>`).join('');
$('marks').onclick = e => { const t = e.target.dataset.t; if (t) { release(); clock = +t - 5; playing = true; $('start').hidden = true; ui(); } };

function ui() {
  const free = mode === 'free'; document.body.dataset.mode = mode;
  $('left').textContent = ended() ? 'Watch again' : 'Back to where I left the story'; $('now').hidden = ended() && clock >= clockAt(LENGTH - .01) - 1;
  $('play').textContent = playing ? 'Pause' : 'Play'; $('back').hidden = !free || !$('start').hidden; $('rate').value = rate;
  document.body.classList.toggle('clean', clean); $('labels').textContent = VIEWS[labels]; $('caption').hidden = free || labels === 2 || !$('start').hidden; $('who').hidden = !free || labels === 2;
}
let last = {};
const put = (id, s) => { if (last[id] !== s) { last[id] = s; $(id).textContent = s; } };
function tick() {
  put('clock', time(clock, true)); $('bar').value = clock; $('bar').style.setProperty('--p', (clock - START) / (END - START) * 100 + '%');
  if (mode === 'story') { const l = lineAt(story), s = shotAt(story); put('say', l); put('note', l ? (s.rate ? `Shown at ${s.rate} times speed. ` : '') + (s.note ?? '') : ''); return; }
  const o = cam.on; if (!o) { put('name', 'Free camera'); put('detail', 'Tap any ship, plane or symbol to follow it'); return; }
  put('name', o.name); let d = o.type ? TYPES[o.type]?.name ?? o.type[0].toUpperCase() + o.type.slice(1) : o.note ?? '';
  if (o.kind === 'plane') { pose(o, clock, P);
    d += airborne(o, clock) ? `, ${o.unit.scout ? '' : o.unit.name + ', '}${Math.round((P.speed ?? 0) / KNOT / 5) * 5} knots, ${Math.round(P.y / 10) * 10} m up` : `, ${o.scout ? 'aboard ' + o.ship.name : 'on ' + o.ship.name + '’s deck'}, leaves at ${time(o.launch)}`; }
  if (o.invented) d += ', position invented. Her name isn’t known either';
  put('detail', d);
}
window.fog = { lock() { lock = true; quality = 0; resize(); }, get quality() { return quality; }, seek(s) { mode = 'story'; blend = null; story = s; clock = clockAt(s); playing = false; $('start').hidden = true; ui(); }, look(o, t) { release(null); blend = null; clock = t; playing = false; $('start').hidden = true; Object.assign(cam, { on: null }, o, o.on ? { on: find(o.on) } : {}); ui(); }, SHOTS };
ui(); requestAnimationFrame(frame);
