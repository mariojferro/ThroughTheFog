// The guided path, in three versions built from one list of shots. SHORT plays the core lines, LONG adds the extras;
// both run in true real time (except where `until` squeezes a stretch of the clock into the shot), with skips between
// shots. REAL has every line and plays the whole hour with nothing skipped, with quiet shots in between.
// The words are the script in docs/script-dawn-omniscient.md. Each line has a number, part.line, such as 6.3, the same in all three.
//
// lines: subtitles in order. x('...') is an extra. A number is that many seconds of silence. HERE is the moment `cue` names.
// t: clock time the shot starts, or cue: the clock time at HERE. real: when it starts in the real-time version, if different.
// look: what the camera is on. move: glide there from wherever the last shot ended; then yaw, pitch and dist are where it arrives.
// yaw: the side it watches from, in degrees; `rel` measures it from the way the subject is pointing (0 = ahead of it, 90 = its right).
// A look ending in * is a whole squadron. Pairs move from one value to the other. wide: how much further back to stand on a narrow screen.
// before: runs straight into the next shot. hold: keep the shot even when all its words are extras. search: draw the search plan on the map.
import { START, END, at } from './data.js';
import { spot, places } from './sim.js';
const x = s => ({ x: s }), HERE = { here: true };
const SPED = 'This is six minutes, passing in half of one.'; // only true at story pace
const place = (id, e = 0, n = 0) => { const p = places.find(q => q.id === id); return [p.e + e, p.n + n]; };
const M = [195000, -150000]; // metres east and north: a point between the fleet, Midway and the Americans
const PACIFIC = [-1300000, -3400000], JAPAN = [-1900000, 150000], REST = [-400000, -170000], EAST = [900000, -620000]; // other map centres
const MAIN = place('main'), CONVOY = place('convoy', 250000, 60000), MIDWAY = place('midway'), US = place('us'), SEARCH = [230000, -90000];
// What the map holds back until the line that mentions it: [line, seconds later, seconds to appear]. If a version leaves
// that line out, the next choice counts.
const REVEAL = { past: [['2.2', 1, 1.5]], 'route-carriers': [['2.10', -1, 7], ['3.1', -2, 4]], 'route-main': [['3.2', 0, 3]], main: [['3.1', 3, 1]], guard: [['3.1', 3.5, 1]], kondo: [['3.1', 4, 1]], 'route-kondo': [['3.1', 4, 3]], kurita: [['3.1', 4.5, 1]],
  mines: [['3.1', 5, 1]], convoy: [['3.1', 4, 1]], 'route-convoy': [['3.3', 0, 3]], subs: [['3.4', 0, 1.5]], us: [['5.5', -1, 2]], pby: [['6.2', 0, 1]], sbd: [['6.4', 3, 1], ['15.1', 0, 1.5]], b17: [['15.4', -1, 1.5], ['15.1', 0, 1.5]] };
const SHOTS = [
  // 1. Four in the morning
  { part: 1, t: at(4, 0), look: 'akagi', rel: 1, yaw: [214, 202], pitch: [5, 7], dist: [330, 400],
    lines: [1.5, 'Four in the morning. June 4, 1942.', 'Aboard the Japanese aircraft carrier Akagi, a trumpet calls every man to his station.'], note: 'Order documented; the trumpet reported' },
  { part: 1, look: 'akagi', move: 1, rel: 1, yaw: 300, pitch: 9, dist: 190,
    lines: ['She is the flagship. Admiral Nagumo, who commands this force, is aboard.', 1], note: 'Reported' },
  { part: 1, look: 'akagi', rel: 1, yaw: [34, 48], pitch: [5, 4], dist: [430, 380],
    lines: ['It is still almost dark. From her deck, the other three carriers are only outlines, signaling by lamp.', 1.5], note: 'Reported' },
  { part: 1, look: 'akagi', rel: 1, yaw: [196, 176], pitch: [7, 5], dist: [240, 260],
    lines: [x('Her mechanics have been at work since half past two.'), x('Her lookouts are on edge. Twice in the night they reported aircraft in the clouds. No one is sure anything was there.')], note: 'Sightings documented; the rest reported' },
  // 2. Why they are here
  { part: 2, real: at(4, 1, 20), look: M, move: 1, yaw: 180, pitch: 84, dist: 950000,
    lines: [4, 'They are nearly three hundred miles from Midway, a small American base in the middle of the Pacific.', 1], note: 'Documented' },
  { part: 2, look: PACIFIC, move: 1, wide: 2.9, yaw: 180, pitch: 88, dist: 9300000,
    lines: [2, 'Six months ago, these carriers attacked Pearl Harbor. Since then they have fought as far away as Australia.'], note: 'Reported' },
  { part: 2, look: PACIFIC, wide: 2.9, yaw: 180, pitch: 88, dist: [9300000, 9100000],
    lines: [1, 'But the American carriers were not in Pearl Harbor that day. Most of them are still afloat.', 'Admiral Yamamoto, who commands the Japanese fleet, wants them destroyed.'], note: 'Reported' },
  { part: 2, look: M, move: 1, yaw: 180, pitch: 84, dist: 1100000,
    lines: ['So he has chosen to attack a place the Americans cannot give up without a fight.'], note: 'Reported' },
  { part: 2, look: M, move: 1, yaw: 180, pitch: 82, dist: 800000,
    lines: ['Take Midway. And when the American carriers come out to save it, sink them.', 1.5, x('Not everyone agreed. The navy’s own planners said the island could not be supplied, and that the Americans might not come.'),
      x('Yamamoto let it be known he would resign. He got his way.')], note: 'Reported' },
  { part: 2, look: 'fleet', yaw: [196, 210], pitch: [30, 34], dist: [30000, 34000],
    lines: [x('Japan began the war with six big carriers. Two are missing today. One was bombed a month ago in the Coral Sea. The other lost too many of its airmen there.')], note: 'Reported' },
  { part: 2, look: JAPAN, move: 1, wide: 3, yaw: 180, pitch: 87, dist: 4300000,
    lines: [x('These four left Japan nine days ago, and crossed part of the ocean in thick fog.'), 3], note: 'Documented' },
  // 3. The rest of the fleet
  { part: 3, real: at(4, 4), look: REST, move: 1, wide: 3, yaw: 180, pitch: 86, dist: 2300000,
    lines: [1, 'They are not alone. The rest of the Japanese fleet is spread across nearly a thousand miles of ocean.', 1.5], note: 'The ships documented; most positions inferred' },
  { part: 3, look: MAIN, move: 1, yaw: 180, pitch: 85, dist: 1250000,
    lines: ['More than six hundred miles behind them, Yamamoto himself follows in Yamato, the largest battleship in the world.', 1.5], note: 'The distance is inferred' },
  { part: 3, look: CONVOY, move: 1, yaw: 180, pitch: 85, dist: 1250000, lines: ['To the southwest, a convoy is bringing five thousand men to take the island.', 1.5], note: 'Reported' },
  { part: 3, look: EAST, move: 1, wide: 3, yaw: 180, pitch: 86, dist: 2150000, lines: [1, 'And far to the east, submarines are watching for the American carriers.', 2], note: 'Their orders documented; exact places inferred' },
  // 4. Two jobs
  { part: 4, real: at(4, 6, 30), look: M, move: 1, yaw: 180, pitch: 84, dist: 950000,
    lines: ['Out in front, Nagumo has two jobs.', 'Break Midway’s defenses before the troops land.', 'And be ready for the American carriers, if they appear.'], note: 'The two jobs are our way of putting it' },
  { part: 4, look: 'akagi', rel: 1, yaw: [150, 128], pitch: [19, 14], dist: [300, 230],
    lines: ['He has about two hundred and fifty aircraft for both.', 'So this morning, half will go to Midway. Half stay behind, held for ships. That was Yamamoto’s order.'], note: 'Reported' },
  { part: 4, look: 'fleet', yaw: [230, 214], pitch: [24, 30], dist: [22000, 28000],
    lines: ['And his own staff doubt that one strike on Midway will be enough.', 1,
      x('The order was spoken, not written. No record says how long it was meant to hold, or what should give way if both jobs came due at once.')], note: 'Reported' },
  // 5. What he believes
  { part: 5, real: at(4, 9), look: M, yaw: 180, pitch: 84, dist: [980000, 950000],
    lines: ['Nagumo believes two things.', 'That the Americans don’t know he is coming.', 'And that there are no American carriers nearby.', 1.2, 'He is wrong about both.', 1], note: 'His beliefs documented, in his own report; that the Americans knew is reported' },
  { part: 5, look: M, yaw: 180, pitch: 84, dist: [950000, 920000],
    lines: [1.8, 'Three American carriers are waiting, about two hundred and fifty miles to the east.', 1, 'American codebreakers have been reading Japanese navy messages. They have known the target for two weeks.'], note: 'Position documented; the codebreaking reported' },
  { part: 5, look: EAST, move: 1, wide: 3, yaw: 180, pitch: 86, dist: 2300000, lines: [3] },
  { part: 5, look: EAST, wide: 3, yaw: 180, pitch: 86, dist: [2300000, 2250000],
    lines: ['The submarines sent to watch for the carriers got into place too late. The carriers had already passed.', 1.5, x('The admiral in charge of the submarines knew they were late. He did not pass it on.'),
      x('A flying boat was to have looked into Pearl Harbor, to see whether the carriers were still there. That flight was cancelled.')], note: 'Reported' },
  { part: 5, look: MIDWAY, move: 1, yaw: 180, pitch: 84, dist: 420000,
    lines: [x('And two days ago, a submarine off Midway reported the island busy day and night. The report reached Yamamoto’s flagship. Nothing changed.')], note: 'Reported; the submarine’s exact place is invented' },
  // 6. The other side
  { part: 6, look: MIDWAY, yaw: 180, pitch: [80, 82], dist: [170000, 200000], before: 1, lines: ['Midway is already awake.', 1], note: 'Documented' },
  { part: 6, t: at(4, 15), until: at(4, 19, 40), look: MIDWAY, yaw: 180, pitch: [82, 84], dist: [200000, 240000],
    lines: ['At a quarter past four, twenty-two flying boats leave the island to search the ocean. They are looking for this fleet.', 4], note: 'Documented. Their directions follow the plan in one source; another has them all around the island.' },
  { part: 6, look: US, move: 1, yaw: 180, pitch: 82, dist: 330000,
    lines: ['Northeast of the island, the three carriers wait. Two of them have their attack planes on deck, ready for the moment the Japanese are found.', 1], note: 'Position documented; the rest reported' },
  { part: 6, look: US, yaw: 180, pitch: 82, dist: [330000, 260000],
    lines: [x('They are Enterprise, Hornet and Yorktown. Yorktown sends ten planes of her own to search to the north.'), x('Their orders are to hit hard and not be sunk. The carriers matter more than the island.')], note: 'Reported; the search directions are invented' },
  // 7. The fleet
  { part: 7, t: at(4, 20, 45), descent: true, look: 'fleet', move: 1, yaw: 200, pitch: 52, dist: 62000, lines: [6.5] },
  { part: 7, real: at(4, 21, 30), look: 'fleet', yaw: [200, 212], pitch: [52, 46], dist: [62000, 55000],
    lines: ['Twenty ships. Four carriers in a loose square, five miles apart, and sixteen escorts spread around them.',
      'Broken cloud covers most of the sky. It hides them.', 'It will also hide anyone who comes looking.', 1, x('They have no radar. Whatever comes will be seen first by eye.')], note: 'Reported. The seven destroyers with dashed symbols are in invented positions.' },
  // 8. The deck
  { part: 8, look: 'akagi', rel: 1, yaw: [235, 256], pitch: [16, 10], dist: [560, 320], before: 1,
    lines: ['On each carrier, about thirty aircraft are waiting, their engines already warm.', 'Fighters at the front. Bombers behind them, because a loaded bomber needs more deck to get into the air.'], note: 'Reported; the reason for the order is worked out' },
  { part: 8, look: 'akagi-b-9', rel: 1, yaw: [160, 200], pitch: [16, 22], dist: [95, 70], before: 1,
    lines: ['Getting them here has taken nearly two hours.', 'Aircraft are kept below, in the hangars. Each is brought up by elevator, pushed into place by hand, and run for a quarter of an hour before it can fly.',
      'None of it can be hurried. Later this morning, that will matter.'], note: 'Reported' },
  { part: 8, look: 'akagi-f-0', rel: 1, yaw: [40, 66], pitch: [9, 7], dist: [42, 30], before: 1,
    lines: ['The fighter is the Zero. One man, two cannons, two machine guns. Its job is to get the bombers to Midway and back.'], note: 'Reported' },
  { part: 8, look: 'akagi-b-0', rel: 1, yaw: [300, 322], pitch: [14, 11], dist: [48, 36], before: 1,
    lines: ['Behind them on Akagi and Kaga are dive bombers, with two men in each.', x('They dive almost straight down at a target, and let go of a single bomb of about five hundred pounds.'),
      x('Today their targets are Midway’s guns and command posts.')], note: 'The bomb documented; the rest reported' },
  { part: 8, look: 'akagi', rel: 1, yaw: [290, 318], pitch: [10, 13], dist: [170, 200], before: 1,
    lines: [x('The man who led these airmen over Pearl Harbor, Commander Fuchida, should be leading them now. He is aboard, recovering from an operation.'),
      x('On the bridge, Nagumo’s air officer, Genda, has come up from his sickbed. Nagumo looks to him. Genda nods.')], note: 'Reported' },
  { part: 8, cue: at(4, 26), look: 'akagi', rel: 1, yaw: [325, 300], pitch: [11, 13], dist: [250, 330],
    lines: ['Akagi signals by lamp. On deck, an officer swings a red lantern in a circle.', HERE, 10, 'Lieutenant Shirane is first.', 1], note: 'Reported' },
  // 9. Into the air
  { part: 9, look: 'akagi-f-0', hold: true, rel: 1, yaw: [150, 205], pitch: [12, 16], dist: [46, 70],
    lines: [2, x('Another aircraft takes off behind him about every fourteen seconds.'), x('He turns right and flies in a wide circle, so that the others can catch up and join him.'), 8], note: 'Reported; the interval is worked out' },
  // 10. Tomonaga
  { part: 10, cue: at(4, 30, 47), look: 'hiryu-b-0', rel: 1, yaw: [215, 150], pitch: [17, 9], dist: [85, 52],
    lines: [1, 'On Hiryu, Lieutenant Tomonaga will lead the whole strike. It is his first mission against the Americans.',
      x('He flies the heaviest of the three types: a torpedo bomber, with a crew of three.'), x('Its usual weapon is a torpedo, for sinking ships. But today’s target is an island.'),
      'His bomber carries a bomb weighing nearly a ton. There are a hundred and thirty-five meters of deck in front of him.', 'He will need almost all of it.', HERE, 17], note: 'Bomb documented; the rest reported' },
  // 11. All four
  { part: 11, look: 'kaga', rel: 1, yaw: [36, 66], pitch: [9, 13], dist: [250, 400],
    lines: ['Now all four carriers are launching at once. A hundred and eight aircraft, in about eleven minutes.'], note: 'Strike documented; the time reported' },
  { part: 11, look: 'groups', move: 1, yaw: 212, pitch: 42, dist: 27000,
    lines: [2, x('Thirty-six fighters. Thirty-six dive bombers. Thirty-six torpedo bombers, carrying bombs.'), 'Eleven more fighters climb above the fleet, to guard it.', 1], note: 'Strike documented; the eleven fighters reported' },
  { part: 11, look: 'groups', yaw: [212, 216], pitch: [42, 45], dist: [27000, 28500], lines: ['For now, they are all the protection it has in the air.', 1], note: 'Reported' },
  // 12. The search
  { part: 12, look: SEARCH, search: 1, yaw: 180, pitch: 84, dist: [1550000, 1650000], before: 1,
    lines: [1, 'While the strike gathers, seven search planes are leaving one by one, to look for American ships.', 'Seven planes, for an area of ocean larger than California.', 'Nagumo doesn’t expect them to find anything. They are a precaution.',
      x('The Americans have thirty-two search planes in the air this morning.')], note: 'The plan documented; the size of the area reported' },
  { part: 12, cue: at(4, 35), look: 'chikuma-1', rel: 1, yaw: [35, 135], pitch: [9, 12], dist: [140, 60],
    lines: [1, 'This one is from the cruiser Chikuma. At about half past six, its route should take it close to the American carriers.', HERE, 4, 'Its crew will not see them.',
      x('They may have flown above the clouds, with the ships hidden below, or drifted off course. No one knows.'), 3], note: 'Launch documented; the miss and its possible causes reported' },
  // 13. Gathering, and the turn
  { part: 13, t: at(4, 38, 44), until: at(4, 44, 50), look: 'groups', yaw: [214, 226], pitch: [58, 56], dist: [31000, 29000],
    lines: [2, 'The strike gathers in four wide circles, one beside each carrier.', x('Akagi’s and Kaga’s planes circle to the right. Hiryu’s and Soryu’s circle to the left, on the other side of the fleet.'), 4, SPED, 7], note: 'Reported; how the planes closed up is invented' },
  { part: 13, cue: at(4, 45), look: 'groups', yaw: [226, 230], pitch: [56, 52], dist: [29000, 28000],
    lines: [HERE, 10, 'At a quarter to five they turn southeast, all together.', 5], note: 'Reported' },
  { part: 13, look: 'hiryu-b*', move: 1, yaw: 262, pitch: 15, dist: 400,
    lines: [6, x('Tomonaga leads, with the seventeen other bombers from Hiryu around him.'), 1], hold: true, note: 'Reported; the exact formation is invented' },
  { part: 13, look: 'hiryu-b*', yaw: [262, 292], pitch: [15, 11], dist: [400, 330], lines: ['Midway is more than an hour and a half away.', 5], note: 'Worked out from the speed; the exact formation is invented' },
  // 14. What stays behind
  { part: 14, t: at(4, 50), look: 'akagi', rel: 1, yaw: [200, 236], pitch: [16, 20], dist: [420, 560],
    lines: ['Behind them, below deck, the other half is being made ready.', 'On Akagi and Kaga, torpedoes are going onto the bombers that stayed. They are for ships.'], note: 'Reported' },
  { part: 14, look: 'fleet', yaw: [310, 316], pitch: [38, 34], dist: [60000, 70000],
    lines: ['If Midway needs a second strike, these are the only planes Nagumo has to send.', 1.5, x('Up on deck there are only fighters now: the next patrol, warming up.')], note: 'Reported; that no others are left is worked out' },
  // 15. Who finds whom
  { part: 15, t: at(4, 55), look: M, search: 1, yaw: 180, pitch: 84, dist: [980000, 1050000],
    lines: [1, 'By now the American flying boats are forty minutes out from Midway, spreading out over the ocean.', 'Both sides are searching. Neither has found the other.', 1, 'The Americans will be first, half an hour from now.', 2,
      x('Fifteen heavy bombers have left Midway too, bound for the troop convoy. They can be turned north the moment the carriers are found.')], note: 'Reported. How far each plane has flown is worked out.' },
  // 16. Tone
  { part: 16, cue: at(5, 0), look: 'tone-4', rel: 1, yaw: [20, 150], pitch: [8, 12], dist: [170, 62],
    lines: [1, 'Five o’clock. Sunrise.', 'One search plane should have left half an hour ago. It is still here, on the cruiser Tone.', 'Why, no one has ever settled.',
      x('Trouble with the engine or the catapult, perhaps. Or an order that was never given. As far as the record shows, no one tells Nagumo.'), HERE, 6,
      'This is the plane that will find the American carriers.', 'In two and a half hours it will send its first report.', 'Until then, no one in this fleet knows they are there.', 2], note: 'Launch time and report documented; the cause of the delay is unknown' },
  { part: 16, look: 'fleet', from: 'tone-4', yaw: [212, 190], pitch: [20, 70], dist: [120, 160000], lines: [13] },
];

// Pace. PACE stretches every line; TRAVEL stretches them again while the camera makes a big move;
// after a cut to somewhere new there are BREATH seconds before the first words.
const PACE = 1.5, TRAVEL = 1.3, BREATH = 1.8;
const words = s => s.trim().split(/\s+/).length;
const seconds = (l, s) => (typeof l === 'number' ? l : PACE * Math.max(2.4, 1 + words(l) / 2.7)) * (s.from ? TRAVEL : 1);

// A long line is shown as two or more subtitles in turn, all with the same number.
const LONGEST = 118;
function cards(s) {
  if (s.length <= LONGEST) return [s];
  for (const stop of [/[.:] /g, /, /g]) { const at = [...s.matchAll(stop)].map(m => m.index + 1); if (!at.length) continue;
    const k = at.reduce((a, b) => Math.abs(b - s.length / 2) < Math.abs(a - s.length / 2) ? b : a); return [...cards(s.slice(0, k)), ...cards(s.slice(k + 1))]; }
  return [s];
}

let part = 0, n = 0;
for (const s of SHOTS) { // number the lines, then cut them into subtitles
  if (s.part !== part) { part = s.part; n = 0; }
  s.items = s.lines.flatMap(l => { if (typeof l === 'number' || l === HERE) return [{ l }];
    const id = `${part}.${++n}`; return cards(l.x ?? l).map(c => ({ l: c, id, extra: !!l.x })); });
}
const last = v => Array.isArray(v) ? v[1] : v;
function version(extras, whole) {
  const shots = [];
  for (const o of SHOTS) {
    const items = o.items.filter(i => extras || !i.extra);
    if (!o.hold && o.items.some(i => i.id) && !items.some(i => i.id)) continue; // nothing left to say
    shots.push({ ...o, items: items.filter(i => i.l !== HERE), here: items.slice(0, items.findIndex(i => i.l === HERE)).length });
  }
  shots.forEach((s, i) => {
    const p = shots[i - 1];
    if (s.move) { const h = p.rel && !s.rel ? 130 : 0; s.from = p.look; s.yaw = [last(p.yaw) + h, s.yaw]; s.pitch = [last(p.pitch), s.pitch]; s.dist = [last(p.dist), s.dist]; s.wasWide = p.wide; }
    else if (!s.from && p && String(s.look) !== String(p.look)) { // a cut: a moment before the words
      if (typeof s.items[0]?.l === 'number') s.items[0] = { l: Math.max(s.items[0].l, BREATH) }; else { s.items.unshift({ l: BREATH }); s.here++; } }
    s.lines = s.items.map(i => i.l); s.ids = s.items.map(i => i.id ?? '');
  });
  if (!whole) return track(shots);
  return track(shots.filter(s => !s.descent).map(s => {
    if (s.real) s.t = s.real;
    if (s.until) { delete s.until; const k = s.lines.indexOf(SPED); if (k >= 0) { s.lines.splice(k, 1); s.ids.splice(k, 1); } }
    return s;
  }), true);
}

function track(shots, whole) {
  let s0 = 0;
  for (const s of shots) { let t = 0; s.times = s.lines.map(l => { const a = t; t += seconds(l, s); return a; }); s.dur = t; if (s.cue) s.t = s.cue - s.times[s.here]; }
  for (let i = shots.length - 2; i >= 0; i--) if (shots[i].before) shots[i].t = shots[i + 1].t - shots[i].dur; // runs straight into the next shot
  shots.forEach((s, i) => {
    if (s.t == null) { const p = shots[i - 1]; s.t = p.t + p.dur * (p.rate ?? 1); } // carries on from the last one
    if (s.until) s.rate = (s.until - s.t) / s.dur;
  });
  if (whole) shots = fill(shots);
  for (const s of shots) { s.at = whole ? s.t - START : s0; s0 = s.at + s.dur; }
  const when = {}; for (const k of shots) k.ids.forEach((id, i) => { when[id] ??= k.at + k.times[i]; });
  const length = s0, shotAt = s => shots.findLast(k => k.at <= s) ?? shots[0];
  const line = s => { const k = shotAt(s); return [k, k.times.findLastIndex(a => a <= s - k.at + 1e-6)]; };
  return { shots, length, whole, shotAt,
    seen(what, s) { const r = REVEAL[what]?.find(r => r[0] in when); return r ? Math.min(1, Math.max(0, (s - when[r[0]] - r[1]) / r[2])) : 1; },
    clockAt(s) { const k = shotAt(s); return k.t + Math.min(k.dur, s - k.at) * (k.rate ?? 1); },
    lineAt(s) { const [k, i] = line(s), l = k.lines[i]; return typeof l === 'string' ? l : ''; },
    idAt(s) { const [k, i] = line(s); return k.ids[i] || ''; },
    storyAtClock(t) { // the shot covering this moment, or the next one
      const k = shots.find(k => t < k.t + k.dur * (k.rate ?? 1)); return k ? k.at + Math.max(0, t - k.t) / (k.rate ?? 1) : length - .01;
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
export const SHORT = version(false), LONG = version(true), REAL = version(true, true);
