// Midway Atoll as it was in June 1942, traced by hand from the map "Midway Islands, June, 1942" in the Marine Corps history
// "Marines at Midway" (Heinl, 1948; public domain). The shapes, runways, scrub, hangars and tanks are from that map, good to
// about 20 m. The reef is from its small inset, good to about 100 m. Heights: Sand Island 39 feet at most, Eastern 12 (same book).
// Heights and sizes of buildings are estimated. Sand Island is larger today: it was filled in after the war.
const PX = 14.4, MID = [270, 250]; // metres to one map dot, from its scale bar; and the dot that sits on Midway's position
const m = ([x, y]) => [(x - MID[0]) * PX, (MID[1] - y) * PX]; // metres east and north of Midway's position
const list = s => s.trim().split(/\s+/).map(p => m(p.split(',').map(Number)));
const inset = s => s.trim().split(/\s+/).map(p => { const [x, y] = p.split(',').map(Number); return m([477 + (x - 497) * 5.18, 188 + (y - 98) * 5.18]); });
export const ISLANDS = [
  { name: 'Sand Island', high: 5, label: m([125, 255]), shore: list(`67,199 82,201 98,198 108,193 120,190 135,187 150,186 157,183 170,185 182,187 193,189 201,196 212,203 232,204 249,205
    253,215 255,223 252,222 247,210 240,207 222,207 209,207 203,217 198,230 190,243 182,256 173,267 166,281 158,297 150,303 138,309 124,319 107,331 90,340 72,348 60,352 41,352 28,359 22,365
    20,358 17,348 16,336 18,326 23,319 33,311 40,297 47,291 56,284 61,273 66,255 71,239 74,222 71,212 67,204`) },
  { name: 'Eastern Island', high: 2.2, label: m([470, 262]), shore: list(`358,272 364,271 372,270 382,266 393,262 403,257 414,250 423,243 432,236 443,226 455,216 463,207 470,196 475,189 478,188 481,194 485,201 489,212 495,222 501,237 504,247 509,256 517,259 512,266 508,269 500,272
    490,275 478,277 466,281 456,285 440,285 430,284 421,283 412,287 404,287 396,283 384,280 370,277 361,275`) },
  { name: '', high: 1.2, shore: list('266,254 269,253 275,258 274,260 270,259') }, { name: '', high: 1.2, shore: list('311,255 314,254 325,262 338,266 338,269 324,265') } ];
export const SCRUB = [list('109,200 114,192 124,189 140,187 151,189 153,199 146,206 137,207 134,212 126,213 120,210'), list('106,243 115,237 126,235 134,243 129,250 132,265 131,272 124,271 112,270 103,264 102,256 108,249'),
  list('451,260 466,257 480,252 489,254 496,260 501,265 495,269 487,266 478,263 471,266 470,275 462,279 444,281 437,277 440,270 448,267')];
// Runways and hard standing: from, to, width in metres.
const strip = (a, b, w) => ({ a: m(a), b: m(b), w });
export const PAVED = [strip([421, 278], [483, 211], 85), strip([395, 272], [495, 240], 85), strip([461, 217], [506, 262], 85),
  strip([45, 337], [97, 292], 14), strip([74, 292], [118, 292], 10), strip([118, 292], [160, 257], 10), strip([160, 257], [166, 241], 60), strip([166, 241], [183, 213], 10), strip([168, 248], [180, 252], 60), strip([183, 206], [203, 182], 10)];
// Buildings: middle, width, length, height, turned (degrees). Round ones are fuel tanks.
const b = (x, y, w, l, h, turn = 0, round) => ({ at: m([x, y]), w, l, h, turn, round });
export const BUILDINGS = [b(163, 248, 75, 70, 16, 25), b(174, 245, 75, 65, 16, 25), b(166, 252, 40, 60, 8, 25), b(103, 275, 25, 90, 6, 60), b(74, 294, 25, 30, 7),
  ...[[139, 241], [143, 247], [136, 252], [147, 254], [140, 262], [149, 259], [147, 238], [153, 244]].map(([x, y]) => b(x, y, 14, 45, 8, 50)), ...[[128, 226], [132, 231], [137, 235], [133, 219], [138, 223]].map(([x, y]) => b(x, y, 14, 40, 7, 130)),
  ...[[178, 224], [181, 217], [184, 211], [190, 227], [193, 222], [196, 217]].map(([x, y]) => b(x, y, 20, 40, 7, 25)),
  ...[[145, 283], [149, 279], [153, 278], [158, 199], [161, 197], [165, 195]].map(([x, y], i) => b(x, y, i % 3 ? 16 : 26, 0, 9, 0, true)),
  b(471, 238, 22, 65, 9, 45), b(417, 257, 25, 50, 7, 90), b(427, 254, 20, 50, 7), b(489, 223, 15, 80, 5, 90), b(489, 229, 15, 80, 5, 90), b(470, 207, 12, 30, 5, 45), b(475, 203, 12, 30, 5, 45), b(476, 211, 12, 30, 5, 45)];
export const REEF = [inset('417,13 422,9 434,6 444,4 451,5 460,8 468,13 478,20 484,28 492,37 501,48 507,60 511,74 515,88 515,100 511,109 503,115 494,118 482,119 471,118'), // the outer edge, open to the west and at the channel
  inset('446,123 438,123 430,127 420,132 408,135 396,134 385,129 377,121 372,111 370,99 371,89 376,85 380,89')];
export const LAGOON = inset('376,85 375,72 376,58 387,50 391,40 392,34 401,28 405,18 410,13 417,13 434,6 451,5 468,13 484,28 501,48 511,74 515,100 503,115 482,119 462,119 446,123 430,127 408,135 385,129 372,111 370,99');
export const FIELD = m([425, 274]); // the southwest end of the long runway, where planes start their run: estimated
export const FIELD_COURSE = Math.atan2(62, 67); // northeast along it, in radians: estimated
