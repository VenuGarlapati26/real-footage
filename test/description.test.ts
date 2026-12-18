// The YouTube description reads like a real channel's: hook, what you'll learn, the question, chapters, then credits.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { description, discoveries, chapterLines } from "../growth/description";

const ep = JSON.parse(readFileSync("episodes/E001-iss-16-sunrises.json", "utf8"));
const rights = [{ credit: "NASA / JSC, 2019", license: "Public domain (NASA media guidelines)", page: "https://images.nasa.gov/details/x" }];
const d = description(ep, "en", { format: "short", rights, synthetic: true, subtitles: ["en", "hi", "es", "pt"] });
console.log(d + "\n---");
const lines = d.split("\n");
assert.equal(lines[0], ep.title.en);
assert.ok(lines.indexOf("In under a minute:") > 0);
assert.doesNotMatch(d, /images\.nasa\.gov|wikipedia|synthetic|Public domain|endorsement|Footage:/i, "no footage list, links or tool notes");
const cc = description(ep, "en", { format: "short", synthetic: true, rights: [...rights, { credit: "Jane Doe (Wikimedia Commons)", license: "CC BY-SA 4.0", page: "https://commons.wikimedia.org/x" }] });
assert.match(cc, /Footage: Jane Doe \(CC BY-SA 4\.0\)/); assert.doesNotMatch(cc, /commons\.wikimedia/, "a licence that requires credit gets one short line, no links");
assert.ok(discoveries(ep, "en").includes("28,000 km per hour"));
assert.equal(d.split("\n").filter(l => l.startsWith("• ")).length, 3, "Shorts: 3 points");
assert.match(description(ep, "en", { format: "long", rights, synthetic: true, subtitles: ["en", "hi", "es", "pt"] }), /Subtitles: हिन्दी, Español, Português/);
assert.match(d, /#Shorts/);
assert.ok(d.length < 5000);
// chapters: shown only when YouTube would accept them
assert.deepEqual(chapterLines([{ at: 20, title: "How fast" }, { at: 70, title: "Night side" }], "en"), ["0:00 Intro", "0:20 How fast", "1:10 Night side"]);
assert.deepEqual(chapterLines([{ at: 20, title: "A" }], "en"), []);
const long = description(ep, "en", { format: "long", rights, synthetic: true, chapters: [{ at: 15, title: "Speed" }, { at: 75, title: "Night" }] });
assert.match(long, /Chapters:\n0:00 Intro\n0:15 Speed\n1:15 Night/); assert.match(long, /In this video you'll discover:/); assert.doesNotMatch(long, /#Shorts/);
assert.match(description(ep, "hi", { format: "short", rights, synthetic: true }), /एक मिनट से कम में:/);
// the writer's own description fields win: a precise summary and facts for this exact video
const written = { ...structuredClone(ep), youtube: {
  summary: { en: "Real footage from the International Space Station shows why its crew sees 16 sunrises every day. You see the station's 92-minute orbit and the night side of Earth." },
  points: [{ en: "The station travels at about 28,000 km per hour." }, { en: "One full orbit takes about 92 minutes." }, { en: "That makes 16 sunrises and sunsets a day." }, { en: "Crews sleep on a fixed schedule, not by the sun." }],
  keywords: ["iss", "space", "astronauts"] } };
const w = description(written, "en", { format: "short", rights, synthetic: true }); console.log(w);
assert.match(w, /^They See 16 Sunrises.*\n\nReal footage from the International Space Station/); assert.match(w, /• One full orbit takes about 92 minutes\./);
assert.equal(w.split("\n").filter(l => l.startsWith("• ")).length, 3); assert.match(w, /#iss #space #astronauts #Shorts$/);
const { cleanYoutube } = await import("../growth/writer");
const dirty: any = { sources: [{ id: "S1", claims: ["It orbits every 92 minutes."] }], youtube: { summary: { en: "It orbits every 92 minutes." }, points: [{ en: "One orbit is 92 minutes." }, { en: "It weighs 999 tonnes." }, "bad"], keywords: ["ISS", "Deep Space!"] } };
cleanYoutube(dirty); assert.equal(dirty.youtube.points.length, 1, "a point with a number not in the sources is dropped"); assert.deepEqual(dirty.youtube.keywords, ["iss", "deepspace"]);
console.log("description tests: all passed");
