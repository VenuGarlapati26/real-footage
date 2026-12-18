# How Lumora grows itself

Everything below runs on its own. The daily run (18:30 IST) makes and schedules the videos; the growth review
(Mon + Thu) learns, writes the next episodes and does the channel chores.

## 1. Only strong ideas are made (growth/editor.ts)
Every candidate idea (trend radar, Notion picks, the pillar lists) is cleaned of hashtags, emoji and channel names and
scored 1-10 by the commissioning editor in one Gemini call:
- 9-10: a concrete, astonishing real subject (place, animal, machine, natural event, structure, body part, historic
  event) with one number or fact that makes people say "wait, what?", easy to show with real footage.
- 7-8: solid, specific, visual, true.
- 1-6: vague, abstract, news/politics/war/religion/celebrity, fiction (films, games, characters), or already made.
Only 7+ ideas are written, each tied to the exact Wikipedia article the script comes from. The editor also adds its own
9+ ideas, spread over the pillars that perform best. Films, games and fiction are blocked in code as well, and a title
must name the real subject of its source article, or the writer rewrites it.

## 2. More of what works (growth/pillars.ts)
Each review scores every topic pillar and story format by 7-day views against the channel's median, on every platform.
The next week's episodes lean towards the winners (at most a third of the week for any one pillar, never the same
pillar twice in a row) and about 30% keep testing the others. Publish slots and thumbnail styles are learned the same way.

## 3. Every view leads to the next video (autopilot/grow.ts)
- Playlists: every video goes into its pillar's playlist ("Extreme Earth | Lumora" ...), so viewers binge.
- Short <-> long: when an episode's long video is out, its Short's description gets "Full video: ..." on top, and the
  long video links back to the Short.
- First comment: the episode's question is posted as the first comment once the video is public (YouTube refuses
  comments on scheduled videos). Pin it in the YouTube app: the API cannot pin.

## 4. The scoreboard
channel/reports/scoreboard.md: subscribers, and per video views, % watched, subscribers gained and shares, best first.
Updated every review. channel/reports/<date>.md has what the review learned and wrote.

## 5. Long videos never get stuck
A long video that fails is recorded in the ledger; after two failures that episode is skipped for long videos, so one
broken episode cannot block every long day. Shots that fade to black are skipped while editing, and 4K is only chosen
when the render finishes well inside the job's time limit (1440p or 1080p otherwise).

## What only you can do (no API exists)
- Reply to comments in the first hour, and pin the first comment.
- On each Short: Studio -> the Short -> Related video -> its long video.
- Instagram / Facebook / TikTok: the code posts there at the same moment as YouTube once docs/PLATFORMS.md is set up.
