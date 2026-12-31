# Through the Fog

A battle explainer in 3D, running live in the browser. It plays like a narrated movie; the viewer can look around or fly anywhere at any moment while the story keeps going, and return to its camera with one button. Mario is the designer.

## Where things stand

December 31, 2026: Mario gave the go-ahead to build. The first piece is Midway, the start of June 4, 1942, to about 5:00, around the Japanese carriers. The timeline is in its third draft, checked against *Shattered Sword*. A first version in plain shapes runs, smoothly on Mario's device. Mario has reviewed it and likes it.

Decided by Mario: true scale for ships, planes and distances, with unit symbols (or something similar) when the camera pulls out. Viewers follow planes and ships from outside first; in or on the vehicle comes later. The plain models are good as they are: get everything else historically right before making them detailed. Sea, sky and clouds came first, then the narration script, which Mario approved. It plays as subtitles; no voice-over for now. One button steps through four views: names and symbols, names only, symbols only, and a clean view that looks like real life, with nothing over the scene. Up close there are only names; symbols are for the map view, once the ships are too small to see (the clean view shows both there). The exact changeover is still being tested: the “Symbols appear at” slider is for Mario to find it, and comes out afterwards. Symbols follow US Navy printed charts of the 1940s, not the modern NATO standard, which Mario found too modern; `src/symbols.js` lists which chart each shape comes from. Midway is there as real islands, at true scale, and the American planes take off from it (Mario: “Midway needs to exist as well”). The three American carriers and their escorts are there as plain shapes; the other Japanese forces are still map symbols, to be built when a chapter goes there. Everything moves with the clock. The wide map shows every Japanese force near Midway and where each side came from: solid for recorded routes, dotted where only some points are known, dashed for what lies ahead. Everyone is always in place and moving, wherever the story is looking: Mario calls that the point of the project. Only the story's own camera brings forces onto the map line by line (`REVEAL` in `src/story.js`); as soon as the viewer takes the camera, the map shows them all. Looking around never stops the story: any touch hands the camera to the viewer (`release` in `src/main.js`). It stays on whatever they were watching, through every scene change, until they press “Follow the story”. Mario doesn't like cuts: the full and real-time versions fly between shots (`src/flight.js`); the short one still cuts, which Mario allowed. On screen, say “location estimated”, never “invented”; the docs keep the stricter ratings, and the About page explains the difference. The carrier force is called Kido Butai, introduced in 1.3. Say the time when the story moves from background to events. When the story is about the planes, they must be visible: planes too small to see get a small plane shape each, and on the map each carrier's planes are one group with a dotted ring where they circle. Friend and enemy colors will later depend on the perspective. Subtitles run a third slower than the first version, slower still during big camera moves. Every line has a number (part.line) shown on screen during development. There are three versions of the story: short (core lines) and full (core and extra lines), which skip quiet stretches, and real time, which has every line and skips nothing.

**The script leads the build.** The plan is agreed in outline, under "The script plan" in the project summary: the whole battle, three scripts (omniscient first, then one from each side, each hiding what its side didn't know), and two depths. On December 31, 2026, Mario approved the first chapter, dawn (`docs/script-dawn-omniscient.md`), and asked for it to be built; it is built, and Mario's first round of notes on it is done (listed at the end of the script); the reworded lines wait for Mario's review. The other nine chapters aren't written. Don't build them before their scripts are approved.

**Read `docs/project-summary.md` first.** It separates what Mario has asked for from what Claude has suggested. Treat the suggestions as open until he agrees to them, including the order of work, the look, and the wording of the captions.

## History

- The facts about the battle in the summary are from memory. Confirm them against the sources it lists before relying on them.
- Never present an inferred or invented detail as documented.

## Layout

- `docs/project-summary.md`: the idea, the suggested approach, sources and open questions.
- `docs/timeline-dawn.md`: the timeline for the first piece, with sources, ratings, conflicts and gaps.
- `docs/narration-dawn.md`: the first narration script, replaced on December 31, 2026. Kept for reference only.
- `docs/script-dawn-omniscient.md`: the script for chapter 1, dawn, omniscient, approved by Mario. Every line is marked core or extra. The subtitles in `src/story.js` use it word for word; change both together.
- `docs/reference-montemayor.md`: notes on a three-part YouTube breakdown Mario likes: how it tells the story, and claims to check. Not a source for the timeline.

- `src/data.js`: the history the scene plays: positions, launches, courses. Correct facts here and in the timeline together.
- `src/land.js`: coastlines for the wide map, from Natural Earth (public domain).
- `src/midway.js`: Midway's islands, runways, buildings and reef as they were in June 1942, traced from a public domain Marine Corps map.
- `src/weather.js`: cloud, sea, wind, visibility and moon, with sources.
- `src/sim.js`: works out where everything is at any moment, straight from the clock. Nothing is simulated.
- `src/story.js`: the guided path: shots, subtitles and their ratings. Shots are timed so each launch falls inside its silence. One list of shots makes `SHORT`, `LONG` and `REAL`; `x('...')` marks an extra line. `REAL` plays the whole hour, with quiet shots in the gaps.
- `src/flight.js`: the path the camera takes between two subjects.
- `src/scene.js`, `src/symbols.js`, `src/main.js`, `src/index.html`: the 3D shapes, the unit symbols, the camera and controls, the page.
- `test/check.mjs`: checks launch times, counts, speeds and that nothing jumps.

`npm install`, then `npm run build` writes the whole thing to one page, `dist/index.html`. `npm test` runs the checks. Run them after any change to `data.js` or `sim.js`.

This GitHub project is public. Book pages, transcripts and images that belong to others stay in Mario's private Google Drive folder "Through the Fog"; only facts and notes in our own words go here.

Keep this file up to date as decisions are made and code arrives.
