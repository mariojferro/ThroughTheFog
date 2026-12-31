// The guided path: a series of shots in true real time (except where `rate` says otherwise),
// with skips between them. The words are the script in docs/narration-dawn.md.
//
// lines: subtitles in order; a number is that many seconds of silence.
// t: clock time the shot starts, or cue: [clock time, n] to make line n start at that time.
// look: what the camera is on. from: where it moves in from. yaw: the side it watches from, in degrees;
// `rel` measures it from the way the subject is pointing (0 = ahead of it, 90 = its right).
// Pairs move from one value to the other. hide: a place to keep off the map for now.
import { at } from './data.js';
const M = [195000, -150000]; // metres east and north: a point between the fleet, Midway and the Americans
export const SHOTS = [
  { t: at(4, 0), look: 'akagi', rel: 1, yaw: [214, 202], pitch: [5, 7], dist: [330, 400],
    lines: [1.5, 'Four in the morning. June 4, 1942.', 'Aboard the aircraft carrier Akagi, a trumpet calls every man to his station.'],
    note: 'Order documented; the trumpet reported' },
  { look: 'akagi', rel: 1, yaw: [34, 48], pitch: [5, 4], dist: [430, 380],
    lines: ['It is still almost dark. From her deck, the other three carriers are only outlines, signaling to each other by lamp.', 1.5], note: 'Reported' },
  { look: M, from: 'akagi', yaw: [178, 180], pitch: [20, 84], dist: [400, 950000], hide: 'us',
    lines: [4, 'They are nearly three hundred miles from Midway, a small American base in the middle of the Pacific.'], note: 'Documented' },
  { look: M, yaw: 180, pitch: 84, dist: 950000, hide: 'us',
    lines: ['They have come to break its defenses, so that it can be invaded.', 'Their commander, Admiral Nagumo, believes two things.',
      'That the Americans don’t know he is coming.', 'And that there are no American carriers nearby.', 1.2, 'He is wrong about both.', 1], note: 'His beliefs documented, in his own report; that the Americans knew is reported' },
  { look: M, yaw: 180, pitch: 84, dist: [950000, 920000],
    lines: [1.8, 'Three American carriers are waiting, about two hundred and fifty miles to the east.', 1], note: 'Documented' },
  { t: at(4, 20), look: 'fleet', from: M, yaw: [180, 200], pitch: [84, 52], dist: [920000, 62000], lines: [6.5] },
  { look: 'fleet', yaw: [200, 212], pitch: [52, 46], dist: [62000, 55000],
    lines: ['Twenty ships. Four carriers in a loose square, five miles apart, and sixteen escorts spread around them.',
      'Broken cloud covers most of the sky. It hides them.', 'It will also hide anyone who comes looking.', 1], note: 'Reported. The seven destroyers with dashed symbols are in invented positions.' },
  { look: 'akagi', rel: 1, yaw: [235, 262], pitch: [16, 9], dist: [560, 300], before: 1,
    lines: ['On each carrier, about thirty aircraft are waiting, their engines already warm.', 'Fighters at the front. Bombers behind them, because they need more of the deck to get off the ground.'], note: 'Reported; the reason is worked out' },
  { cue: [at(4, 26), 1], look: 'akagi', rel: 1, yaw: [325, 300], pitch: [11, 13], dist: [250, 330],
    lines: ['Akagi signals by lamp. On deck, an officer swings a red lantern in a circle.', 10, 'Lieutenant Shirane is first.', 1], note: 'Reported' },
  { look: 'akagi-f-0', rel: 1, yaw: [150, 205], pitch: [12, 16], dist: [46, 70],
    lines: [2, 'Another aircraft follows him about every fourteen seconds.', 'He turns right, and circles, and waits for them.', 7], note: 'Reported; the interval is worked out' },
  { cue: [at(4, 30, 47), 6], look: 'hiryu-b-0', rel: 1, yaw: [215, 150], pitch: [17, 9], dist: [85, 52],
    lines: [1, 'On Hiryu, Lieutenant Tomonaga will lead the whole strike.', 'He has flown in China. This is his first mission against the Americans.',
      'His bomber carries nearly a ton,', 'and he has a hundred and thirty-five meters of deck left to get it flying.', 'He will need almost all of it.', 17], note: 'Bomb documented; the rest reported' },
  { look: 'fleet', yaw: [206, 214], pitch: [44, 50], dist: [30000, 38000],
    lines: ['Now all four carriers are launching at once. A hundred and eight aircraft, in about eleven minutes.', 'Eleven more fighters climb up through the cloud to guard the fleet.',
      'For now, they are all the protection it has in the air.', 1], note: 'Strike documented; the fighters reported' },
  { cue: [at(4, 35), 2], look: 'chikuma-1', rel: 1, yaw: [35, 135], pitch: [9, 12], dist: [140, 60],
    lines: ['The rest of the plan is to look. Seven search planes will fan out to the east and south, just in case.', 1, 'This one is from the cruiser Chikuma.',
      'At about half past six it should pass close to the American carriers.', 'It will never report them.', 'Perhaps it was above the clouds. Perhaps it was off course. We don’t know.', 2], note: 'Launch documented; the miss reported' },
  { t: at(4, 38, 44), rate: 14, look: 'fleet', yaw: [214, 226], pitch: [56, 52], dist: [52000, 48000],
    lines: [3, 'The strike gathers in four great circles, one beside each carrier.', 6, 'This is six minutes, passing in half of one.', 6.5], note: 'Reported; how the planes closed up is invented' },
  { cue: [at(4, 45), 1], look: 'hiryu-b-0', rel: 1, yaw: [215, 150], pitch: [14, 10], dist: [170, 130],
    lines: [1, 'At a quarter to five they turn southeast, all together.', 2, 'Midway is more than an hour and a half away. And it is already awake.',
      'Its own search planes have been in the air for half an hour, looking for this fleet.', 2], note: 'The turn reported; the search planes documented' },
  { t: at(4, 52), look: 'fleet', yaw: [310, 316], pitch: [38, 34], dist: [70000, 78000],
    lines: [1.5, 'Behind them, below deck, a second wave is being made ready.', 'Its torpedoes are meant for ships, in case any appear.', 1.5], note: 'Reported' },
  { cue: [at(5, 0), 4], look: 'tone-4', rel: 1, yaw: [20, 150], pitch: [8, 12], dist: [170, 62],
    lines: [1, 'Five o’clock. Sunrise.', 'One search plane should have left half an hour ago. It is still here, on the cruiser Tone.', 'Why, no one has ever settled.', 6,
      'This is the plane that will find the American carriers.', 'In two and a half hours it will send its first report.', 'Until then, no one in this fleet knows they are there.', 2], note: 'Launch time and report documented; the cause of the delay is unknown' },
  { look: 'fleet', from: 'tone-4', yaw: [212, 190], pitch: [20, 70], dist: [120, 160000], lines: [13] },
];

const words = s => s.trim().split(/\s+/).length;
export const seconds = l => typeof l === 'number' ? l : Math.max(2.4, 1 + words(l) / 2.7); // time to read a line
for (const s of SHOTS) { let t = 0; s.at = 0; s.times = s.lines.map(l => { const a = t; t += seconds(l); return a; }); s.dur = t; if (s.cue) s.t = s.cue[0] - s.times[s.cue[1]]; }
let s0 = 0; SHOTS.forEach((s, i) => {
  if (s.before) s.t = SHOTS[i + 1].t - s.dur;             // runs straight into the next shot
  if (s.t == null) { const p = SHOTS[i - 1]; s.t = p.t + p.dur * (p.rate ?? 1); } // carries on from the last one
  s.at = s0; s0 += s.dur;
});
export const LENGTH = s0;
export const shotAt = s => SHOTS.findLast(x => x.at <= s) ?? SHOTS[0];
export const clockAt = s => { const x = shotAt(s); return x.t + Math.min(x.dur, s - x.at) * (x.rate ?? 1); };
export function lineAt(s) { const x = shotAt(s), i = x.times.findLastIndex(a => a <= s - x.at + 1e-6), l = x.lines[i]; return typeof l === 'string' ? l : ''; }
export function storyAtClock(t) { // the shot covering this moment, or the next one
  const x = SHOTS.find(k => t < k.t + k.dur * (k.rate ?? 1)); return x ? x.at + Math.max(0, t - x.t) / (x.rate ?? 1) : LENGTH - .01;
}
