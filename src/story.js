// The guided path: a series of shots, each in true real time, with skips between them.
// look: what the camera is on. yaw: the side it watches from, in degrees; `rel` measures it
// from the way the subject is pointing (0 = ahead of it, 90 = its right). Pairs move from one to the other.
import { at } from './data.js';
const M = [195000, -150000]; // metres east and north: a point between the fleet, Midway and the Americans
export const SHOTS = [
  { t: at(4, 20), dur: 11, look: M, yaw: 180, pitch: 84, dist: 980000, text: 'June 4, 1942, 4:20 in the morning. Four Japanese aircraft carriers are about 240 nautical miles from Midway, about to attack it.' },
  { t: at(4, 20, 11), dur: 11, look: M, yaw: 180, pitch: 84, dist: [980000, 900000], text: 'Three American carriers are 215 nautical miles away. The Japanese don’t know they are there.', note: 'Documented' },
  { t: at(4, 20, 22), dur: 9, look: 'fleet', from: M, yaw: [180, 200], pitch: [84, 58], dist: [900000, 62000], text: '' },
  { t: at(4, 20, 31), dur: 13, look: 'fleet', yaw: [200, 212], pitch: [58, 46], dist: [62000, 55000], text: 'The four carriers sail in a loose square, about eight kilometers apart, with their escorts spread around them.', note: 'Reported. The seven destroyers with dashed symbols are in invented positions.' },
  { t: at(4, 25, 26), dur: 16, look: 'akagi', yaw: [235, 262], pitch: [16, 9], dist: [560, 300], rel: 1, text: 'Akagi, the flagship. Thirty-one aircraft are parked on her deck, fighters at the front, and their engines are warm.', note: 'Reported' },
  { t: at(4, 25, 42), dur: 26, look: 'akagi', yaw: [325, 300], pitch: [11, 14], dist: [260, 330], rel: 1, text: '4:26. Lieutenant Shirane’s Zero goes first.', note: 'Reported' },
  { t: at(4, 26, 8), dur: 30, look: 'akagi-f-0', yaw: [150, 205], pitch: [12, 16], dist: [46, 70], rel: 1, text: 'He circles to wait for the rest. Another plane leaves Akagi every fourteen seconds or so.', note: 'Reported; the interval is worked out from “about seven minutes”' },
  { t: at(4, 30, 38), dur: 24, look: 'hiryu-b-0', yaw: [205, 160], pitch: [15, 10], dist: [70, 60], rel: 1, text: 'On Hiryu, Lieutenant Tomonaga leads the whole strike. His bomber is the heaviest kind here, and he has about 135 meters of deck to get it flying.', note: 'Reported' },
  { t: at(4, 31, 2), dur: 18, look: 'fleet', yaw: [206, 214], pitch: [44, 50], dist: [30000, 36000], text: 'By 4:31 all four carriers are launching at once.', note: 'Reported' },
  { t: at(4, 34, 57), dur: 20, look: 'chikuma-1', yaw: [35, 120], pitch: [9, 12], dist: [130, 60], rel: 1, text: '4:35. The cruiser Chikuma sends off a scout. In two hours it should pass close to the American ships, and it will never report them.', note: 'Launch documented; the miss reported' },
  { t: at(4, 39, 40), dur: 22, rate: 14, look: 'fleet', yaw: [214, 226], pitch: [56, 52], dist: [52000, 48000], text: 'The strike gathers in four circles, one beside each carrier. Eleven other fighters climb away to guard the fleet.', note: 'Shown at 14 times speed. Reported; how the planes closed up is invented.' },
  { t: at(4, 44, 48), dur: 26, look: 'hiryu-b-0', yaw: [215, 150], pitch: [14, 10], dist: [170, 130], rel: 1, text: '4:45. All together, 108 aircraft turn southeast for Midway, more than an hour and a half away.', note: 'Reported' },
  { t: at(4, 52), dur: 18, look: 'fleet', yaw: [310, 316], pitch: [38, 34], dist: [70000, 78000], text: 'Behind them, the fleet follows at 24 knots. Its search planes are fanning out to the east.', note: 'Documented' },
  { t: at(4, 59, 44), dur: 42, look: 'tone-4', yaw: [30, 150], pitch: [9, 12], dist: [140, 60], rel: 1, text: '5:00, at sunrise. The cruiser Tone finally launches her last scout, thirty minutes late. This is the plane that will find the American ships.', note: 'Documented. Why it was late is still unknown.' },
  { t: at(5, 0, 26), dur: 16, look: 'fleet', from: 'tone-4', yaw: [215, 180], pitch: [30, 80], dist: [2500, 700000], text: 'The first piece ends here. Stay and look around if you like.' },
];
let s0 = 0; for (const s of SHOTS) { s.at = s0; s0 += s.dur; }
export const LENGTH = s0;
export const shotAt = s => SHOTS.findLast(x => x.at <= s) ?? SHOTS[0];
export const clockAt = s => { const x = shotAt(s); return x.t + Math.min(x.dur, s - x.at) * (x.rate ?? 1); };
export function storyAtClock(t) { // the shot covering this moment, or the next one
  const x = SHOTS.find(k => t < k.t + k.dur * (k.rate ?? 1)); return x ? x.at + Math.max(0, t - x.t) / (x.rate ?? 1) : LENGTH - .01;
}
