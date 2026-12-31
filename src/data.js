// The history. Change facts here, not in the drawing code.
// Every item comes from docs/timeline-dawn.md. `rating` uses that page's words:
// documented, reported, inferred, invented.

export const at = (h, m, s = 0) => h * 3600 + m * 60 + s; // local Midway time, in seconds
export const START = at(4, 0), END = at(5, 2);
export const NM = 1852, KNOT = NM / 3600;

// Fleet course and speed, from Nagumo's report. Documented.
export const TRACK = [
  { t: at(3, 54), course: 130, knots: 20 },
  { t: at(4, 42), course: 135, knots: 20 },
  { t: at(4, 50), course: 135, knots: 24 },
];

// Positions at 4:30 in metres east and north of Akagi. Reported: measured from
// Shattered Sword's diagram (figure 7-2). Holding them all hour is an assumption.
// Ship lengths and widths other than the carriers' are from general knowledge, unchecked.
export const SHIPS = [
  { id: 'akagi', name: 'Akagi', type: 'carrier', e: 0, n: 0, len: 261, beam: 31, deck: [249, 30.5, 19], island: -1, sun: 'box', guard: { name: 'Nowaki', ahead: 700, right: 150 } },
  { id: 'kaga', name: 'Kaga', type: 'carrier', e: -5190, n: 6055, len: 248, beam: 32.5, deck: [248, 30.5, 21], island: 1, sun: 'plain', guard: { name: 'Hagikaze', ahead: 1130, right: 400 } },
  { id: 'hiryu', name: 'Hiryu', type: 'carrier', e: 6142, n: 5161, len: 227, beam: 22, deck: [217, 27, 13], island: -1, sun: 'plain', guard: { name: 'Destroyer (unidentified)', ahead: 1030, right: 380 } },
  { id: 'soryu', name: 'Soryu', type: 'carrier', e: 1038, n: 11275, len: 228, beam: 21, deck: [217, 26, 13], island: 1, sun: 'box', guard: { name: 'Isokaze', ahead: 1030, right: 380 } },
  { id: 'nagara', name: 'Nagara', type: 'light cruiser', e: 7555, n: -2826, len: 162, beam: 14 },
  { id: 'tone', name: 'Tone', type: 'heavy cruiser', e: 2566, n: -7036, len: 202, beam: 19 },
  { id: 'chikuma', name: 'Chikuma', type: 'heavy cruiser', e: -10611, n: 9544, len: 202, beam: 19 },
  { id: 'haruna', name: 'Haruna', type: 'battleship', e: 12313, n: 1499, len: 222, beam: 31 },
  { id: 'kirishima', name: 'Kirishima', type: 'battleship', e: -1298, n: 17561, len: 222, beam: 31 },
];

// The other seven destroyers. INVENTED: the sources say only that the destroyers spread
// out as far as 20 km from the carriers. These spots make a plausible screen and nothing more.
// They stay unnamed, because eight names fit eight ships (these and Hiryu's guard) and
// nothing says which is which. Metres east and north of Akagi at 4:30.
export const INVENTED_DESTROYERS = [
  [14000, -7500], [8500, -11000], [-4500, -5500], [-12000, 1500], [-9000, 17000], [6500, 16500], [14000, 9000],
];

// Places far from the fleet, as bearing and distance from it at 4:30. Documented (Bates).
export const PLACES = [
  { id: 'midway', name: 'Midway', bearing: 134, nm: 240, kind: 'island' },
  { id: 'us', name: 'American carriers', note: 'Enterprise, Hornet, Yorktown', bearing: 83, nm: 215, kind: 'us', course: 210, knots: 13.5 }, // course and speed: ordered for the night (Bates); still held at 4:30 is inferred
];

// Japanese submarines near Midway, by latitude and longitude. The two lines are from Yamamoto's orders
// (documented, Bates). That each boat was on her place in line, evenly spaced, is inferred: they arrived
// late, some only on June 3 (Shattered Sword). I-168 was watching Midway itself (reported); her exact place
// is invented. Three more, I-121 to I-123, were sent to French Frigate Shoals and Laysan, and aren't shown.
export const FLEET_AT_430 = [30.95, 179.28];
export const SUBS = [
  { id: 'sub-168', name: 'I-168', note: 'location estimated', at: [27.95, -177.62], invented: true },
  ...line('sub-a', 'Seven submarines', 'I-156 to I-159, I-162, I-165, I-166', 7, [28.333, -162.333], [26, -165]),
  ...line('sub-b', 'Four submarines', 'I-169, I-171, I-174, I-175', 4, [23.5, -166.333], [20, -166.333]),
];
function line(id, name, note, n, a, b) {
  return Array.from({ length: n }, (_, i) => { const k = i / (n - 1); return { id: `${id}-${i + 1}`, name, note, unnamed: i > 0, at: [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k] }; });
}

// The rest of the Japanese fleet near Midway, at 4:30. Worked out from Bates's positions, courses and speeds;
// see docs/timeline-dawn.md. Most are inferred, and could be off by 50 miles or more.
// knots: how fast each moves. Main Body, convoy and minesweepers: Bates. Guard Force, Kondo and Kurita: assumed.
// side: where the name goes (-1 left, 1 right, 0 above, 2 below). minor: named only where there is room.
export const FORCES = [
  { id: 'main', name: 'Main Body, Yamamoto', note: '3 battleships, 1 small carrier', at: [34.68, 169.50], course: 95, side: -1, knots: 15 },
  { id: 'guard', name: 'Takasu', note: '4 battleships', at: [36.99, 167.92], course: 45, side: -1, minor: true, knots: 15 },
  { id: 'kondo', name: 'Kondo', note: '2 battleships, 1 small carrier', at: [27.5, 173.5], course: 81, side: -1, knots: 12 },
  { id: 'convoy', name: 'Invasion convoy, Tanaka', note: '5,000 troops', at: [27.05, 174.01], course: 81, side: 3, knots: 12 },
  { id: 'kurita', name: 'Kurita', note: '4 cruisers', at: [27.21, 175.15], course: 81, side: 1, minor: true, knots: 12 },
  { id: 'mines', name: 'Minesweepers', note: '', at: [25.76, 176.73], course: 62, side: 1, minor: true, knots: 8 },
];

// The American ships near Midway at dawn: Yorktown's Task Force 17, and Enterprise and Hornet's Task Force 16 about
// ten miles south of it (Bates, for the night; still so at 4:30 is inferred). Which ships were there is documented.
// Where each one sat inside its force is ESTIMATED: a ring of escorts around the carriers, nothing more.
// Metres ahead and right of the force's middle. Sizes are from general knowledge, unchecked.
const YORKTOWN_CLASS = { type: 'carrier', len: 247, beam: 25.4, deck: [244, 26.2, 17], island: 1 };
export const US_FORCES = [
  { n: 0, ships: [{ id: 'yorktown', name: 'Yorktown', ahead: 0, right: 0, ...YORKTOWN_CLASS }],
    cruisers: ['Astoria', 'Portland'], destroyers: ['Hammann', 'Anderson', 'Hughes', 'Morris', 'Russell', 'Gwin'], rings: [1700, 2900] },
  { n: -10 * NM, ships: [{ id: 'enterprise', name: 'Enterprise', ahead: 0, right: 750, parked: 33, ...YORKTOWN_CLASS }, { id: 'hornet', name: 'Hornet', ahead: 0, right: -750, parked: 33, ...YORKTOWN_CLASS }],
    cruisers: ['New Orleans', 'Minneapolis', 'Vincennes', 'Northampton', 'Pensacola', 'Atlanta'], destroyers: ['Phelps', 'Worden', 'Monaghan', 'Aylwin', 'Balch', 'Conyngham', 'Benham', 'Ellet', 'Maury'], rings: [2300, 3700] },
];

// Routes across the wide map. path: latitude, longitude, and a date to show there. loose: only the ends are known,
// joined by a straight line. fog: the stretch in thick fog, as path positions. ahead: planned course and miles, dashed.
// Carriers: Bates's waypoints and the track chart in Nagumo's report. Others: Bates.
export const ROUTES = [
  { id: 'carriers', side: 'jp', to: 'fleet', fog: [6, 8.5], ahead: [135, 84], path: [[34.1, 132.5, 'May 26'], [32.6, 132.2], [28.5, 137.6], [28.5, 141.5], [31, 150, 'May 29'],
    [34.2, 161.3, 'May 31'], [35.9, 166.8, 'June 1'], [37.33, 171.67, 'June 2'], [34.6, 175.1, 'June 3']] },
  { id: 'main', side: 'jp', to: 'main', ahead: [95, 180], path: [[32.6, 132.2], [28.83, 140], [28.83, 144.67], [35, 165]] },
  { id: 'convoy', side: 'jp', to: 'convoy', loose: true, ahead: [81, 180], path: [[15.2, 145.7, 'May 27'], [25.3, 162.3], [26.38, 169.66]] },
  { id: 'kondo', side: 'jp', to: 'kondo', loose: true, path: [[32.6, 132.2]] },
  { id: 'us', side: 'us', to: 'us', loose: true, path: [[21.35, 202.05, 'May 28 and 30'], [32.04, 187.06, 'June 2']] },
];
// What the Americans have in the air. From Midway: 22 flying boats at about 4:15 (documented; Bates, Shattered Sword).
// Bates gives the plan drawn here: 22 lines across the half circle from 200 to 020 degrees, at about 100 knots. Shattered
// Sword has them all around the island. The B-17s left "immediately" after them (Bates) for the convoy; their minute and speed are inferred.
// From Yorktown: ten planes to the north, out to 100 miles (combat narrative, Bates), at 4:20 or 4:31; which directions is invented.
// gap: seconds between takeoffs, up: metres they climb to; both estimated. Sixteen of the flying boats were the kind with wheels,
// based on Eastern Island (Marine Corps history); all of them take off from its runway here, which is a simplification.
export const US_FLIGHTS = [
  { id: 'pby', from: 'midway', t: at(4, 15), n: 22, bearings: [200, 380], knots: 100, name: 'Flying boats', note: '22 searching', label: 9, type: 'pby', gap: 9, up: 300 },
  { id: 'b17', from: 'midway', t: at(4, 20), n: 15, to: 'convoy', knots: 150, name: 'B-17 bombers', note: '15, bound for the convoy', label: 0, type: 'b17', gap: 14, up: 900 },
  { id: 'sbd', from: 'us', t: at(4, 20), n: 10, bearings: [270, 450], knots: 100, name: 'Yorktown’s search', note: '10 planes', label: 5, type: 'sbd', gap: 15, up: 450 },
];

// The planned search: 300 miles out, then 60 to the left; Haruna's plane 150 and 40. Documented (Nagumo).
export const SEARCH_LEGS = { plan: [300, 60], 'haruna-7': [150, 40] };

// Earlier attacks by these carriers, shown on the widest map.
export const PAST = [['Pearl Harbor', 'December 7, 1941', 21.35, 202.05], ['Darwin', 'February 19, 1942', -12.46, 130.84]];
export const LABELS = [['Japan', 36.4, 138.4], ['Hawaii', 19.6, 204.5]];

// Launches. Start times and order on deck: Shattered Sword, reported. The gap between
// planes is inferred from "about seven minutes" per carrier.
// `gather` is the assembly circle: metres ahead and right of the carrier, from the diagram.
export const LAUNCHES = [
  { ship: 'akagi', t: at(4, 26), turn: 1, gather: [614, 3738], units: [
    { id: 'akagi-f', type: 'zero', n: 9, name: 'Akagi fighters', lead: 'Shirane' },
    { id: 'akagi-p', type: 'zero', n: 3, name: 'Akagi patrol', people: ['Tanaka Katsumi', 'Ohara', 'Sano'], patrol: { ahead: 5000, right: 4000, up: 2000 } },
    { id: 'akagi-b', type: 'val', n: 18, name: 'Akagi dive bombers', lead: 'Chihaya' },
    { id: 'akagi-s', type: 'kate', n: 1, name: 'Akagi search plane', people: ['Nishimori'], search: 181 } ] },
  { ship: 'hiryu', t: at(4, 28), turn: -1, gather: [1936, -2942], units: [
    { id: 'hiryu-f', type: 'zero', n: 9, name: 'Hiryu fighters', lead: 'Shigematsu' },
    { id: 'hiryu-p', type: 'zero', n: 3, name: 'Hiryu patrol', people: ['Mori', 'Yamamoto Toru', 'Sakai'], patrol: { ahead: 5000, right: -12000, up: 4000 } },
    { id: 'hiryu-b', type: 'kate', n: 18, name: 'Hiryu level bombers', lead: 'Tomonaga' } ] },
  { ship: 'kaga', t: at(4, 30), turn: 1, gather: [236, 3377], units: [
    { id: 'kaga-f', type: 'zero', n: 9, name: 'Kaga fighters', lead: 'Iizuka' },
    { id: 'kaga-p', type: 'zero', n: 2, name: 'Kaga patrol', people: ['Yamamoto Akira', 'Hirayama'], patrol: { ahead: -5500, right: 6500, up: 2000 } },
    { id: 'kaga-b', type: 'val', n: 18, name: 'Kaga dive bombers', lead: 'Ogawa' },
    { id: 'kaga-s', type: 'kate', n: 1, name: 'Kaga search plane', people: ['Yoshino'], search: 158 } ] },
  { ship: 'soryu', t: at(4, 30), turn: -1, gather: [2132, -2843], units: [
    { id: 'soryu-f', type: 'zero', n: 9, name: 'Soryu fighters', lead: 'Suganami' },
    { id: 'soryu-p', type: 'zero', n: 3, name: 'Soryu patrol', people: ['Harada', 'Okamoto', 'Nagasawa'], patrol: { ahead: -4500, right: -17500, up: 4000 } },
    { id: 'soryu-b', type: 'kate', n: 18, name: 'Soryu level bombers', lead: 'Abe' } ] },
];
export const LAUNCH_SPAN = 7 * 60;       // seconds each carrier takes. Reported.
export const GATHER_RADIUS = 1355;       // metres, from the diagram. Reported.
export const DEPART = at(4, 45), STRIKE_KNOTS = 125, STRIKE_BEARING = 134;

// Floatplanes. Documented (Nagumo), except Haruna's minute, which isn't recorded.
// The patrol routes are invented.
export const FLOATPLANES = [
  { id: 'haruna-7', ship: 'haruna', t: at(4, 30), type: 'dave', name: 'Haruna search plane', search: 31 },
  { id: 'chikuma-1', ship: 'chikuma', t: at(4, 35), type: 'jake', name: 'Chikuma No. 1', search: 77 },
  { id: 'chikuma-4', ship: 'chikuma', t: at(4, 38), type: 'jake', name: 'Chikuma No. 4', search: 54 },
  { id: 'tone-a', ship: 'tone', t: at(4, 38), type: 'dave', name: 'Tone submarine patrol', circle: 15000 },
  { id: 'tone-1', ship: 'tone', t: at(4, 42), type: 'jake', name: 'Tone No. 1', search: 123 },
  { id: 'chikuma-a', ship: 'chikuma', t: at(4, 50), type: 'dave', name: 'Chikuma submarine patrol', circle: 19000 },
  { id: 'tone-4', ship: 'tone', t: at(5, 0), type: 'jake', name: 'Tone No. 4', people: ['Amari'], search: 100 },
];

// Marks on the time bar.
export const EVENTS = [
  { t: at(4, 0), text: 'All hands to stations', rating: 'documented' },
  { t: at(4, 26), text: 'Akagi starts launching', rating: 'reported' },
  { t: at(4, 28), text: 'Hiryu starts launching', rating: 'reported' },
  { t: at(4, 30), text: 'Kaga and Soryu start launching', rating: 'reported' },
  { t: at(4, 35), text: 'Chikuma No. 1 leaves to search', rating: 'documented' },
  { t: at(4, 45), text: 'The strike heads for Midway', rating: 'reported' },
  { t: at(5, 0), text: 'Tone No. 4 leaves, 30 minutes late', rating: 'documented' },
];
