// The guided path, in two versions. `story` is a series of shots in true real time (except where `until`
// squeezes a stretch of the clock into the shot), with skips between them. `real` plays the whole hour with
// nothing skipped: the same shots at their real moments, and quiet shots with no words in between.
// The words are the script in docs/narration-dawn.md. Each line has a number, part.line, such as 6.3.
//
// lines: subtitles in order; a number is that many seconds of silence.
// t: clock time the shot starts, or cue: [clock time, n] to make line n start at that time.
// look: what the camera is on. from: where it moves in from. yaw: the side it watches from, in degrees;
// `rel` measures it from the way the subject is pointing (0 = ahead of it, 90 = its right).
// A look ending in * is a whole squadron. Pairs move from one value to the other. wide: how much further back to stand on a narrow screen.
import { START, END, at } from './data.js';
const SPED = 'This is six minutes, passing in half of one.'; // only true at story pace
const M = [195000, -150000]; // metres east and north: a point between the fleet, Midway and the Americans
const JAPAN = [-1900000, 150000], REST = [-400000, -170000], EAST = [900000, -620000]; // map centres: the way from Japan, the whole fleet, the submarines
// What the map holds back until the line that mentions it: [line, seconds later, seconds to appear].
const REVEAL = { 'route-carriers': ['2.3', -1, 7], 'route-main': ['2.5', 0, 3], main: ['2.4', 4, 1], guard: ['2.4', 4.5, 1], kondo: ['2.4', 5, 1], 'route-kondo': ['2.4', 5, 3], kurita: ['2.4', 5.5, 1],
  mines: ['2.4', 6, 1], convoy: ['2.4', 5, 1], 'route-convoy': ['2.6', 0, 3], subs: ['2.7', 0, 1.5], us: ['2.12', -1, 2] };
const SHOTS = [
  { part: 1, t: at(4, 0), look: 'akagi', rel: 1, yaw: [214, 202], pitch: [5, 7], dist: [330, 400],
    lines: [1.5, 'Four in the morning. June 4, 1942.', 'Aboard the aircraft carrier Akagi, a trumpet calls every man to his station.'],
    note: 'Order documented; the trumpet reported' },
  { part: 1, look: 'akagi', rel: 1, yaw: [34, 48], pitch: [5, 4], dist: [430, 380],
    lines: ['It is still almost dark. From her deck, the other three carriers are only outlines, signaling to each other by lamp.', 1.5], note: 'Reported' },
  { part: 2, look: M, from: 'akagi', yaw: [178, 180], pitch: [20, 84], dist: [400, 950000],
    lines: [4, 'They are nearly three hundred miles from Midway, a small American base in the middle of the Pacific.'], note: 'Documented' },
  { part: 2, look: M, yaw: 180, pitch: 84, dist: 950000, lines: ['They have come to break its defenses, so that it can be invaded.'], note: 'Documented' },
  { part: 2, look: JAPAN, from: M, wide: 3, yaw: 180, pitch: [84, 87], dist: [950000, 4300000],
    lines: [3, 'They left Japan nine days ago, and crossed part of the ocean in thick fog.', 3], note: 'Documented' },
  { part: 2, look: REST, from: JAPAN, wide: 3, yaw: 180, pitch: [87, 86], dist: [4300000, 2300000],
    lines: ['They are not alone. The rest of the Japanese fleet is spread across nearly a thousand miles of ocean.', 1.5], note: 'The ships documented; most positions inferred' },
  { part: 2, look: REST, yaw: 180, pitch: 86, dist: [2300000, 2250000],
    lines: ['More than six hundred miles behind them, Admiral Yamamoto follows in Yamato, the largest battleship in the world.', 1, 'To the southwest, a convoy is bringing five thousand men to take the island.', 1], note: 'The distance is inferred; the convoy reported' },
  { part: 2, look: EAST, from: REST, yaw: 180, pitch: 86, dist: [2250000, 2150000],
    lines: [2, 'And far to the east, submarines are watching for American carriers.', 2], note: 'Their orders documented; exact places inferred' },
  { part: 2, look: M, from: EAST, yaw: 180, pitch: [86, 84], dist: [2150000, 950000], lines: [2, 'The man commanding the carriers, Admiral Nagumo, believes two things.'], note: 'His beliefs documented, in his own report' },
  { part: 2, look: M, yaw: 180, pitch: 84, dist: 950000,
    lines: ['That the Americans don’t know he is coming.', 'And that there are no American carriers nearby.', 1.2, 'He is wrong about both.', 1], note: 'His beliefs documented, in his own report; that the Americans knew is reported' },
  { part: 2, look: M, yaw: 180, pitch: 84, dist: [950000, 920000],
    lines: [1.8, 'Three American carriers are waiting, about two hundred and fifty miles to the east.', 'The submarines sent to watch for them got into place too late. The carriers had already passed.', 1.5], note: 'Position documented; the late submarines reported' },
  { part: 3, t: at(4, 20), descent: true, look: 'fleet', from: M, yaw: [180, 200], pitch: [84, 52], dist: [920000, 62000], lines: [6.5] },
  { part: 3, look: 'fleet', yaw: [200, 212], pitch: [52, 46], dist: [62000, 55000],
    lines: ['Twenty ships. Four carriers in a loose square, five miles apart, and sixteen escorts spread around them.',
      'Broken cloud covers most of the sky. It hides them.', 'It will also hide anyone who comes looking.', 1], note: 'Reported. The seven destroyers with dashed symbols are in invented positions.' },
  { part: 4, look: 'akagi', rel: 1, yaw: [235, 262], pitch: [16, 9], dist: [560, 300], before: 1,
    lines: ['On each carrier, about thirty aircraft are waiting, their engines already warm.'], note: 'Reported' },
  { part: 4, look: 'akagi-f-0', rel: 1, yaw: [40, 66], pitch: [9, 7], dist: [42, 30], before: 1,
    lines: ['At the front are the fighters: the Zero. One man, two cannons, two machine guns.', 'Their job is to get the bombers to Midway and back.'], note: 'Reported' },
  { part: 4, look: 'akagi-b-0', rel: 1, yaw: [300, 322], pitch: [14, 11], dist: [48, 36], before: 1,
    lines: ['Behind them on Akagi and Kaga are dive bombers, with two men in each.', 'They dive almost straight down at a target, and let go of a single bomb of about five hundred pounds.',
      'Today their targets are Midway’s guns and command posts.'], note: 'The bomb documented; the rest reported' },
  { part: 4, look: 'akagi', rel: 1, yaw: [250, 262], pitch: [13, 10], dist: [330, 300], before: 1,
    lines: ['Bombers wait at the back because, loaded, they need more of the deck to get off the ground.'], note: 'The reason is worked out' },
  { part: 4, cue: [at(4, 26), 1], look: 'akagi', rel: 1, yaw: [325, 300], pitch: [11, 13], dist: [250, 330],
    lines: ['Akagi signals by lamp. On deck, an officer swings a red lantern in a circle.', 10, 'Lieutenant Shirane is first.', 1], note: 'Reported' },
  { part: 5, look: 'akagi-f-0', rel: 1, yaw: [150, 205], pitch: [12, 16], dist: [46, 70],
    lines: [2, 'Another aircraft takes off behind him about every fourteen seconds.', 'He turns right and flies in a wide circle, so that the others can catch up and join him.', 7], note: 'Reported; the interval is worked out' },
  { part: 6, cue: [at(4, 30, 47), 7], look: 'hiryu-b-0', rel: 1, yaw: [215, 150], pitch: [17, 9], dist: [85, 52],
    lines: [1, 'On Hiryu, Lieutenant Tomonaga will lead the whole strike. It is his first mission against the Americans.',
      'He flies the heaviest of the three types: a torpedo bomber, with a crew of three.', 'Its usual weapon is a torpedo, for sinking ships.',
      'But today’s target is an island. So it carries a bomb instead, weighing nearly a ton.', 'There are a hundred and thirty-five meters of deck in front of him.', 'He will need almost all of it.', 17], note: 'Bomb documented; the rest reported' },
  { part: 7, look: 'kaga', rel: 1, yaw: [36, 66], pitch: [9, 13], dist: [250, 400],
    lines: ['Now all four carriers are launching at once. A hundred and eight aircraft, in about eleven minutes.'], note: 'Strike documented; the time reported' },
  { part: 7, look: 'groups', from: 'kaga', yaw: [196, 212], pitch: [13, 42], dist: [400, 27000],
    lines: ['Thirty-six fighters. Thirty-six dive bombers. Thirty-six torpedo bombers, carrying bombs.', 'Another eleven fighters climb above them, to guard the fleet.', 1], note: 'Strike documented; the eleven fighters reported' },
  { part: 7, look: 'groups', yaw: [212, 216], pitch: [42, 45], dist: [27000, 28500],
    lines: ['For now, they are all the protection it has in the air.', 1], note: 'Reported' },
  { part: 8, cue: [at(4, 35), 3], look: 'chikuma-1', rel: 1, yaw: [35, 135], pitch: [9, 12], dist: [140, 60],
    lines: ['While the strike gathers, seven search planes are leaving one by one, to look for American ships.', 'Nagumo doesn’t expect them to find any. They are a precaution.', 1, 'This one is from the cruiser Chikuma.',
      'At about half past six, its route should take it close to the American carriers.', 'Its crew will not see them.', 'They may have flown above the clouds, with the ships hidden below, or drifted off course. No one knows.', 2], note: 'Launch documented; the miss and its possible causes reported' },
  { part: 9, t: at(4, 38, 44), until: at(4, 44, 50), look: 'groups', yaw: [214, 226], pitch: [58, 56], dist: [31000, 29000],
    lines: [2, 'The strike gathers in four wide circles, one beside each carrier.', 'Akagi’s and Kaga’s planes circle to the right. Hiryu’s and Soryu’s circle to the left, on the other side of the fleet.', 3, SPED, 5], note: 'Reported; how the planes closed up is invented' },
  { part: 10, cue: [at(4, 45), 1], look: 'groups', yaw: [226, 230], pitch: [56, 52], dist: [29000, 28000],
    lines: [10, 'At a quarter to five they turn southeast, all together.', 5], note: 'Reported' },
  { part: 10, look: 'hiryu-b*', from: 'groups', yaw: [230, 262], pitch: [52, 15], dist: [28000, 400],
    lines: [3, 'Tomonaga leads, with the seventeen other bombers from Hiryu around him.', 1], note: 'Reported; the exact formation is invented' },
  { part: 10, look: 'hiryu-b*', yaw: [262, 292], pitch: [15, 11], dist: [400, 330],
    lines: ['Midway is more than an hour and a half away. And it is already awake.',
      'Its own search planes have been in the air for half an hour, looking for this fleet.', 2], note: 'Documented' },
  { part: 11, t: at(4, 52), look: 'fleet', yaw: [310, 316], pitch: [38, 34], dist: [70000, 78000],
    lines: [1.5, 'Behind them, below deck, a second wave is being made ready.', 'Its torpedoes are meant for ships, in case any appear.', 1.5], note: 'Reported' },
  { part: 12, cue: [at(5, 0), 4], look: 'tone-4', rel: 1, yaw: [20, 150], pitch: [8, 12], dist: [170, 62],
    lines: [1, 'Five o’clock. Sunrise.', 'One search plane should have left half an hour ago. It is still here, on the cruiser Tone.', 'Why, no one has ever settled.', 6,
      'This is the plane that will find the American carriers.', 'In two and a half hours it will send its first report.', 'Until then, no one in this fleet knows they are there.', 2], note: 'Launch time and report documented; the cause of the delay is unknown' },
  { part: 12, look: 'fleet', from: 'tone-4', yaw: [212, 190], pitch: [20, 70], dist: [120, 160000], lines: [13] },
];

// Pace. PACE stretches every line; TRAVEL stretches them again while the camera makes a big move;
// after a cut to somewhere new there are BREATH seconds before the first words.
const PACE = 1.5, TRAVEL = 1.3, BREATH = 1.8;
const words = s => s.trim().split(/\s+/).length;
const seconds = (l, s) => (typeof l === 'number' ? l : PACE * Math.max(2.4, 1 + words(l) / 2.7)) * (s.from ? TRAVEL : 1);

let part = 0, n = 0;
SHOTS.forEach((s, i) => {
  if (s.part !== part) { part = s.part; n = 0; }
  s.ids = s.lines.map(l => typeof l === 'string' ? `${part}.${++n}` : '');
  const cut = i && !s.from && String(s.look) !== String(SHOTS[i - 1].look);
  if (cut) { if (typeof s.lines[0] === 'number') s.lines[0] = Math.max(s.lines[0], BREATH); else { s.lines.unshift(BREATH); s.ids.unshift(''); if (s.cue) s.cue[1]++; } }
});

function track(shots, whole) {
  let s0 = 0;
  for (const s of shots) { let t = 0; s.times = s.lines.map(l => { const a = t; t += seconds(l, s); return a; }); s.dur ??= t; if (s.cue) s.t = s.cue[0] - s.times[s.cue[1]]; }
  for (let i = shots.length - 2; i >= 0; i--) if (shots[i].before) shots[i].t = shots[i + 1].t - shots[i].dur; // runs straight into the next shot
  shots.forEach((s, i) => {
    if (s.t == null) { const p = shots[i - 1]; s.t = p.t + p.dur * (p.rate ?? 1); } // carries on from the last one
    if (s.until) s.rate = (s.until - s.t) / s.dur;
  });
  if (whole) shots = fill(shots);
  for (const s of shots) { s.at = whole ? s.t - START : s0; s0 = s.at + s.dur; }
  const when = Object.fromEntries(shots.flatMap(x => x.ids.map((id, i) => [id, x.at + x.times[i]])));
  const length = s0, shotAt = s => shots.findLast(x => x.at <= s) ?? shots[0];
  const line = s => { const x = shotAt(s); return [x, x.times.findLastIndex(a => a <= s - x.at + 1e-6)]; };
  return { shots, length, whole, shotAt,
    seen(what, s) { const r = REVEAL[what]; return r ? Math.min(1, Math.max(0, (s - when[r[0]] - r[1]) / r[2])) : 1; },
    clockAt(s) { const x = shotAt(s); return x.t + Math.min(x.dur, s - x.at) * (x.rate ?? 1); },
    lineAt(s) { const [x, i] = line(s), l = x.lines[i]; return typeof l === 'string' ? l : ''; },
    idAt(s) { const [x, i] = line(s); return x.ids[i] || ''; },
    storyAtClock(t) { // the shot covering this moment, or the next one
      const x = shots.find(k => t < k.t + k.dur * (k.rate ?? 1)); return x ? x.at + Math.max(0, t - x.t) / (x.rate ?? 1) : length - .01;
    } };
}

// Quiet shots for the real-time version: what to look at, from a given time on.
const QUIET = [
  [at(4, 0), ['kaga', 'fleet', 'hiryu', 'tone', 'soryu', 'kirishima', 'akagi', 'chikuma', 'nagara', 'haruna']],
  [at(4, 26), ['akagi', 'akagi-f-0', 'hiryu', 'fleet', 'akagi']],
  [at(4, 31), ['kaga', 'soryu', 'fleet', 'akagi-b-0', 'kaga-b-0', 'hiryu']],
  [at(4, 35, 30), ['akagi-p-0', 'hiryu-b-0', 'kaga', 'fleet', 'haruna-7', 'soryu-f-0']],
  [at(4, 38), ['soryu-b-0', 'fleet', 'akagi-b-0', 'chikuma-4', 'hiryu-p-0', 'kaga-f-0', 'fleet', 'hiryu-b-0']],
  [at(4, 45), ['akagi-p-0', 'kaga-b-0', 'fleet', 'soryu-b-0', 'akagi', 'tone-1', 'hiryu-f-0', 'soryu', 'akagi-s-0']],
  [at(4, 52), ['hiryu-b-0', 'kaga', 'chikuma-a', 'soryu-f-0', 'hiryu', 'fleet', 'kaga-p-0', 'tone']],
];
function fill(shots) {
  const out = []; let t = START, turn = 0;
  const quiet = to => {
    const gap = to - t; if (gap < .01) return;
    const k = Math.max(1, Math.round(gap / 45)), d = gap / k;
    for (let i = 0; i < k; i++) {
      const at0 = t + i * d, look = (list => list[i % list.length])(QUIET.findLast(q => q[0] <= at0 + 1)[1]), y = (turn++ * 137) % 360;
      const kind = look === 'fleet' ? { yaw: [y, y + 14], pitch: [40, 46], dist: [34000, 40000] }
        : look.includes('-') ? { rel: 1, yaw: [y, y + 50], pitch: [9, 15], dist: [75, 110] } : { rel: 1, yaw: [y, y + 34], pitch: [7, 11], dist: [520, 430] };
      out.push({ quiet: true, look, t: at0, dur: d, lines: [d], ids: [''], times: [0], ...kind });
    }
  };
  for (const s of shots) { quiet(s.t); out.push(s); t = s.t + s.dur; }
  quiet(END); return out;
}
const copy = s => ({ ...s, lines: [...s.lines], ids: [...s.ids], cue: s.cue && [...s.cue] });
export const STORY = track(SHOTS.map(copy));
export const REAL = track(SHOTS.filter(s => !s.descent).map(copy).map(s => {
  if (s.part === 3) s.t = at(4, 20, 10);
  if (s.until) { delete s.until; const k = s.lines.indexOf(SPED); s.lines.splice(k, 1); s.ids.splice(k, 1); }
  return s;
}), true);
