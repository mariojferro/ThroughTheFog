# Through the Fog: project summary

December 28, 2026. Written to start the project. Nothing has been built yet. Research began December 29 with `timeline-dawn.md`.

## The idea

A battle explainer like the mapped-out ones on YouTube, but in 3D and running live. It plays like a narrated movie. At any moment the viewer can break away, fly anywhere with a free camera to see what else is happening, and then rejoin the story.

## What Mario has asked for

- A recreation of a battle in 3D, with a free, godmode camera.
- A narrated viewing mode the viewer can lock into and out of.
- Detail down to the individual man. This was said before Midway came up; there, the suggested equivalent is the individual plane and its crew.
- Midway raised as the battle, because it is more about machines than people.
- The draw is the freedom itself: watching the battle play out in real time from any perspective the viewer wants. The story does not need to give them a reason to leave it.
- Third person first: the camera can fly alongside any plane or ship. Views from in or on them (cockpits, decks) come later, if the project gets traction.
- Three narrated perspectives: a God's eye view, then one from each side. Start with the God's eye view.
- Style references: Montemayor and The Operations Room, both on YouTube.
- Its own project, separate from Hundred & Pale.
- The name: Through the Fog. Each battle would be paired with it, as in *Through the Fog: Midway* (the pairing is a suggestion). Not yet checked for other uses of the name.

Everything below is Claude's suggestion, not yet agreed.

## Why Midway

- Planes and ships are rigid, so there is almost no human animation and no hand-to-hand fighting.
- The numbers are manageable: seven carriers, their escorts and a few hundred aircraft.
- Many aircraft can be tied to a named crew and a known fate.
- It is a battle about who knew what. Neither side could see the whole, and the viewer can. That gives the free camera a purpose.

The cost is intimacy: a plane over the ocean is harder to feel for than a man in a line. Cockpits, radio calls and named crews would recover some of it.

Pickett's Charge at Gettysburg was the earlier candidate and is still a good second choice. It is well documented and on well-mapped ground, but needs far more human animation.

## First piece to build

Agreed with Mario, December 29, 2026.

**The start of the day on June 4, 1942, around the Japanese carriers, to about 5:00.** The four carriers launch their strike on Midway Island from about 4:30. If the record shows the day starting earlier, the piece starts there: it does, and the timeline proposes 4:00, when all hands are called to stations. It ends around 5:00, when a scout plane from the cruiser *Tone* leaves late.

- It runs in true real time, around the Japanese fleet only.
- Narrated from the God's eye view. The guided path is still to be worked out.
- The viewer can leave it to fly alongside any ship or plane.
- Decks can be empty of crew at first.
- Ships, planes and distances are at true scale. When the camera pulls out, unit symbols or something similar take over. (Mario, December 31, 2026.)

**What it tests:** is it absorbing to watch the day unfold in real time from wherever you choose, and does it hold up wherever you go?

**Later:** the 10:00 to 10:30 attack, when three carriers are fatally hit within minutes. It reuses the same ships, planes, sea and camera.

## How it would work

- **Scripted, not simulated.** Every ship and plane follows a set path over time. This keeps it true to the history and lets the viewer pause, change speed and scrub backwards.
- **The timeline is the core.** Each entry has a time, a place, a source and a rating: documented, inferred or invented. The 3D scene plays the timeline, so correcting the history means changing an entry, not rebuilding the scene.
- **Who knew what.** Each entry also records which side knew of the event, and when. The God's eye version ignores this; the version from each side is limited by it.
- **Breaking away.** The battle keeps going. On rejoining, the viewer chooses to return to where they left the story or jump to where it is now. There is also a pause.
- **Honest about gaps.** The viewer can see which parts are documented and which are filled in.
- **Technology.** Runs in a browser, using three.js.

## Order of work

1. A rough timeline of the first piece from the main sources.
2. Plain shapes on a flat sea, moving on that timeline. This also exposes contradictions, such as a squadron that would have had to fly impossibly fast.
3. Deeper research where the gaps show.
4. The narration, then the art.

## What the research must settle

Bomb hits and evasive turns apply to the later 10:00 piece.

- Every ship: position, heading and speed, including evasive turns.
- Every squadron: origin, height, time of attack, target and losses.
- Each bomb hit, roughly where it landed, and what was on the decks and in the hangars.
- What each side knew at the time.

## Sources to start from

- American action reports.
- Nagumo's official report, translated by the US Navy after the war.
- *Shattered Sword* by Jonathan Parshall and Anthony Tully, the standard modern work using Japanese records. Read for the start of June 4. It is under copyright, so only facts in our own words, with page numbers, go in this project. It argues against the popular story that the Japanese decks were packed with planes about to launch when the bombs fell.

Nagumo's report is online and has been read for the start of June 4; see `timeline-dawn.md`. The American action reports are not yet checked. Other facts about the battle in this summary are from memory and should be confirmed against these sources.

YouTube explainers are guides, not evidence: useful for a first outline, finding sources, spotting disputes and storytelling. Anything taken from one stays provisional until traced to a source like those above.

## Known difficulties

- **The record is incomplete.** Reports conflict, times were often written down afterward, and the two sides kept different clocks. Exact tracks and dogfights will be partly reconstructed.
- **Water, smoke and fire** carry the look and are the main art challenge.
- **Ship and aircraft models** will be checked closely by enthusiasts.
- **Going beyond the half hour** brings in distance and empty time. The fleets were well over 100 miles apart and the main action ran from dawn to evening, so it would need time compression, quick jumps between places and a map view that zooms into the scene.

## Paused: script first

December 31, 2026: Mario paused development to work out the full script in a separate chat. The build then follows that script, instead of more piecemeal changes. Don't change the scene or story until the script is ready.

Mario's notes waiting for it:

- **1.2:** the blinking signal lamp floats in the air beside *Akagi*. Put it on the ship, probably on the bridge. This is a mistake in the scene, not a script question.
- **1.2:** explain quickly that *Akagi* is the flagship and that Nagumo is aboard.
- **2.5:** center the picture on Yamamoto's force, and say who he is.
- **Parts 4 to 10:** rewritten from Mario's notes, not yet approved.

## The script plan

Talked through with Mario on December 31, 2026. Agreed unless marked open. Chapter 1 is written and approved (`script-dawn-omniscient.md`); the rest isn't written.

- **The script now covers the whole battle,** not only dawn. Dawn is its first chapter.
- **Three scripts:** omniscient, Japanese and American. The omniscient one is written first and is the master; the other two are checked against it. They are separate drafts, not the master with lines removed, because the omniscient one tells what the commanders don't know and the side ones find out with them.
- **A side version hides what that side didn't know,** from the free camera too. It shows what they believed until they learn what is real: for example the American force drawn where it was reported, not where it was. This rests on the record of who knew what, which is patchy, so parts will be rated inferred.
- **"Why" leads:** the plan and its strain. Nagumo has two jobs, Midway and any American carriers, and one set of planes. "How" (the way carriers work) is used where the picture shows it. "Who" stays thin, because thoughts and words aren't invented.
- **The thread through the day** is what Nagumo believes against what is true, with one piece of the truth reaching him in each chapter.
- **Two depths.** Every line is marked core or extra. The short version plays core lines only; the long version plays all of them; real time plays all of them spread across the actual clock. A core line never depends on an extra.
- **Lengths (targets for now):** the short version of the whole battle in 1 to 1.5 hours. Dawn was first set at 8 to 10 minutes; Mario then chose to keep the longer core of the first draft, about 11 to 12 minutes, since this chapter also has to orient the viewer.
- **Dawn starts at 4:00** and catches the viewer up on the map during the quiet before the launch. No separate prologue.
- **Explanation goes in the quiet stretches;** the busy ones say little.
- **Dawn sets up what pays off later:** the half held back, the thin search, *Chikuma*'s plane, *Tone*'s late plane, and that a deck does one thing at a time.

A first outline of the day, for structure only. Times after 5:00 are from memory and the Montemayor videos, not yet checked.

| # | Clock | Chapter | Short version |
|---|---|---|---|
| 1 | 4:00 to 5:00 | Dawn: the strike leaves | 9 min |
| 2 | 5:00 to 7:00 | Found: the fleet is sighted; the strike hits Midway | 8 min |
| 3 | 7:00 to 8:30 | The decision: Midway's planes attack, the rearming order, *Tone*'s report | 15 min |
| 4 | 8:30 to 9:20 | Recovery: the strike lands; American groups search | 6 min |
| 5 | 9:20 to 10:20 | The torpedo squadrons | 10 min |
| 6 | 10:20 to 10:30 | The dive bombers, close to real time | 8 min |
| 7 | 10:30 to 12:30 | *Hiryu* strikes back at *Yorktown* | 7 min |
| 8 | 12:30 to 15:00 | The second strike, on the same carrier | 7 min |
| 9 | 15:00 to 17:10 | *Hiryu* is found and hit | 5 min |
| 10 | After | The sinkings, the cancellation, the following days | 5 min |

- **The story never goes back in time** (Mario): the battle plays out in real time, and that is the point of the project. Clock order, with the Japanese fleet as home, cutting away when something happens elsewhere. Jumps forward are allowed.

- **The story ends when *Yorktown* sinks,** on the morning of June 7 (Mario). Story pace jumps over the quiet stretches as it already does; real time runs the whole span and skips nothing. Chapter 10 in the outline above becomes several short chapters: the evening and night of June 4, then June 5, 6 and 7. That may push the short version toward 90 minutes. It also means ship tracks for three days, not one; between scenes they can be straight lines between known positions, rated inferred.

## To do later

- **Colors by perspective** (Mario): friend and enemy colors change with the perspective being told. The omniscient view gets something more neutral. Until then, red is Japanese and blue is American, as on American maps of 1942.
- **American scenes** (agreed by Mario for later): once the Americans are on the map.

## Open questions

1. Is this one battle done well, or the first of a series?

Answered December 31, 2026: understanding how the battle was won and lost leads; see "The script plan".
