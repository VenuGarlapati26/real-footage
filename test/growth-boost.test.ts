// The commissioning editor (clean ideas, on-topic titles, no fiction) and the weekly growth chores.
import assert from "node:assert/strict";
import http from "node:http";
import { cleanIdea, onTopic, NOT_A_STORY } from "../growth/editor";
import { linkJobs, withLink, scoreboard, playlistTitle } from "../autopilot/grow";

assert.equal(cleanIdea("The Most Beautiful places in China#Nature#Explore#Culture#progres#trips china#Wonders of China#tours"), "The Most Beautiful places in China");
assert.equal(cleanIdea("The Country Closest to Space Isn't Nepal or China! 😱🌍 #Geography #MountEverest"), "The Country Closest to Space Isn't Nepal or China!");
assert.equal(cleanIdea("CHINESE MEGASTRUCTURES | Wonders of Engineering"), "CHINESE MEGASTRUCTURES");
assert.equal(cleanIdea("Impossible TakeOff😱C17 RCAF 701 From Short Runway #aviation #shorts"), "Impossible TakeOff C17 RCAF 701 From Short Runway");
assert.ok(NOT_A_STORY.test("What If a Movie Was Recorded by the Characters?") && NOT_A_STORY.test("MALFOID Part 1 | Original Cinematic Anime"));
assert.ok(!NOT_A_STORY.test("How Tokyo Keeps 33 Million People Moving"));
const china = { title: "Tourism in China", text: "China is one of the most visited countries; the Great Wall and Guilin attract millions of tourists every year." };
assert.equal(onTopic("What If a Stagecoach Wreck Rewires Your Brain?", china), false, "the live run's off-topic title is caught");
assert.equal(onTopic("Why 140 Million Tourists Visit China Every Year", china), true);
assert.equal(onTopic("The Deadly Descent into the Mariana Trench", { title: "Mariana Trench", text: "The Mariana Trench is the deepest oceanic trench on Earth." }), true);

// editor: one Gemini call; low scores, fiction, unknown pillars and repeats are dropped, its own ideas are kept
{
  const reply = { picks: [
    { i: 0, subject: "Tourism in China", topic: "cities", score: 8, why: "visual" },
    { i: 1, subject: "Found footage (film technique)", topic: "space", score: 9, why: "x" },
    { i: 2, subject: "Mariana Trench", topic: "ocean", score: 9, why: "done before" },
    { i: -1, idea: "The Bridge That Sways 2 Metres in the Wind", subject: "Akashi Kaikyō Bridge", topic: "engineering", score: 9, why: "astonishing" },
    { i: -1, idea: "Clouds", subject: "Cloud", topic: "extreme-earth", score: 5, why: "vague" },
    { i: -1, idea: "Lost city", subject: "Atlantis", topic: "nowhere", score: 9, why: "bad pillar" } ] };
  const g = http.createServer((_q, r) => { r.setHeader("content-type", "application/json"); r.end(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(reply) }] } }] })); });
  await new Promise<void>(r => g.listen(0, "127.0.0.1", r));
  Object.assign(process.env, { GEMINI_BASE: `http://127.0.0.1:${(g.address() as any).port}`, GEMINI_API_KEY: "k", GEMINI_MODEL: "m" });
  const { commission } = await import("../growth/editor");
  const picks = await commission([{ idea: "The Most Beautiful places in China#Nature", topic: "general" }, { idea: "A Movie Recorded by Its Characters", topic: "space" }, { idea: "Mariana Trench", topic: "ocean" }],
    ["cities", "space", "ocean", "engineering", "extreme-earth"].map(id => ({ id, name: id })), ["mariana trench"], 4);
  assert.deepEqual(picks.map(p => p.wiki), ["Akashi Kaikyō Bridge", "Tourism in China"]);
  g.close();
}

// growth chores
const L: any[] = [
  { episode: "E1", job: "short", videoId: "S1", status: "scheduled", title: "A #Shorts", topic: "space" },
  { episode: "E1", job: "long", videoId: "L1", status: "scheduled", title: "A", topic: "space" },
  { episode: "E2", job: "short", videoId: "S2", status: "scheduled", title: "B #Shorts", topic: "ocean" },
  { episode: "E3", job: "long", status: "failed", title: "C", topic: "ocean" }];
assert.deepEqual(linkJobs(L, []), [{ videoId: "S1", line: "▶ Full video: https://youtu.be/L1" }, { videoId: "L1", line: "▶ The 30-second version: https://youtube.com/shorts/S1" }]);
assert.deepEqual(linkJobs(L, ["S1", "L1"]), []);
const d = withLink("Desc", "▶ Full video: https://youtu.be/L1"); assert.equal(d, "▶ Full video: https://youtu.be/L1\n\nDesc"); assert.equal(withLink(d, "▶ Full video: https://youtu.be/L1"), d, "added once");
const sb = scoreboard(L, [{ video: "S2", views: 900, averageViewPercentage: 81.2, subscribersGained: 2, shares: 3 }, { video: "S1", views: 120, averageViewPercentage: 55, subscribersGained: 0, shares: 0 }, { video: "zz", views: 5 }]);
assert.deepEqual(sb.rows.map(r => r.title), ["B", "A"]); assert.match(sb.md, /\*\*1020\*\*/);
assert.equal(playlistTitle("Extreme Earth"), "Extreme Earth | Lumora");
console.log("growth boost tests: all passed");
