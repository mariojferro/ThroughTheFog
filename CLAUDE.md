# Through the Fog

A battle explainer in 3D, running live in the browser. It plays like a narrated movie; the viewer can look around or fly anywhere at any moment while the story keeps going, and return to its camera with one button. Mario is the designer.

## Where things stand

December 31, 2026: Mario gave the go-ahead to build. The first piece is Midway, the start of June 4, 1942, to about 5:00, around the Japanese carriers. The timeline is in its third draft, checked against *Shattered Sword*. A first version in plain shapes runs, smoothly on Mario's device. Mario has reviewed it and likes it.

Decided by Mario: true scale for ships, planes and distances, with unit symbols (or something similar) when the camera pulls out. Viewers follow planes and ships from outside first; in or on the vehicle comes later. The plain models are good as they are: get everything else historically right before making them detailed. Sea, sky and clouds came first, then the narration script, which Mario approved. It plays as subtitles; no voice-over for now. One button steps through four views: names and symbols, names only, symbols only, and a clean view that looks like real life, with nothing over the scene. Up close there are only names; symbols are for the map view, once the ships are too small to see (the clean view shows both there). The exact changeover is still being tested: the “Symbols appear at” slider is for Mario to find it, and comes out afterwards. Symbols follow US Navy printed charts of the 1940s, not the modern NATO standard, which Mario found too modern; `src/symbols.js` lists which chart each shape comes from. The story stays with the Japanese fleet for now; American scenes come once the Americans are on the map. The wide map shows every Japanese force near Midway and where each side came from: solid for recorded routes, dotted where only some points are known, dashed for what lies ahead. The story reveals them line by line in part 2 (`REVEAL` in `src/story.js`). Looking around never stops the story: swinging and zooming act on the story's own camera (`nudge` in `src/main.js`), and sliding away or following something else lets go of it while the subtitles carry on. When the story is about the planes, they must be visible: planes too small to see get a small plane shape each, and on the map each carrier's planes are one group with a dotted ring where they circle. Friend and enemy colors will later depend on the perspective. Subtitles run a third slower than the first version, slower still during big camera moves. Every line has a number (part.line) shown on screen during development. There are two versions of the story: story pace, which skips quiet stretches, and real time, which skips nothing.

**Development is paused** (December 31, 2026) while Mario works out the full script. Build toward that script once it's ready; his waiting notes are in the project summary. The plan for it is agreed in outline, under "The script plan" there: the whole battle, three scripts (omniscient first, then one from each side, each hiding what its side didn't know), and two depths. A first draft of the opening chapter is in `docs/script-dawn-omniscient.md`, awaiting Mario's review.

**Read `docs/project-summary.md` first.** It separates what Mario has asked for from what Claude has suggested. Treat the suggestions as open until he agrees to them, including the order of work, the look, and the wording of the captions.

## History

- The facts about the battle in the summary are from memory. Confirm them against the sources it lists before relying on them.
- Never present an inferred or invented detail as documented.

## Layout

- `docs/project-summary.md`: the idea, the suggested approach, sources and open questions.
- `docs/timeline-dawn.md`: the timeline for the first piece, with sources, ratings, conflicts and gaps.
- `docs/timeline-0500-0715.md`: the timeline for the script's second chapter, both sides, first draft. Missing *Shattered Sword* after PDF page 203.
- `docs/narration-dawn.md`: the narration script for the first piece, with the basis for each part. The subtitles in `src/story.js` use it word for word; change both together.
- `docs/script-dawn-omniscient.md`: first draft of the new script's opening chapter, omniscient, with every line marked core or extra. Not approved, and not what the build plays.
- `docs/reference-montemayor.md`: notes on a three-part YouTube breakdown Mario likes: how it tells the story, and claims to check. Not a source for the timeline.

- `src/data.js`: the history the scene plays: positions, launches, courses. Correct facts here and in the timeline together.
- `src/land.js`: coastlines for the wide map, from Natural Earth (public domain).
- `src/weather.js`: cloud, sea, wind, visibility and moon, with sources.
- `src/sim.js`: works out where everything is at any moment, straight from the clock. Nothing is simulated.
- `src/story.js`: the guided path: shots, subtitles and their ratings. Shots are timed so each launch falls inside its silence. `STORY` skips ahead; `REAL` plays the whole hour, with quiet shots in the gaps.
- `src/scene.js`, `src/symbols.js`, `src/main.js`, `src/index.html`: the 3D shapes, the unit symbols, the camera and controls, the page.
- `test/check.mjs`: checks launch times, counts, speeds and that nothing jumps.

`npm install`, then `npm run build` writes the whole thing to one page, `dist/index.html`. `npm test` runs the checks. Run them after any change to `data.js` or `sim.js`.

This GitHub project is public. Book pages, transcripts and images that belong to others stay in Mario's private Google Drive folder "Through the Fog"; only facts and notes in our own words go here.

Keep this file up to date as decisions are made and code arrives.
