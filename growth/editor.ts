// THE COMMISSIONING EDITOR. Before anything is written, every candidate idea (trend radar, Notion picks, pillar lists)
// is cleaned and judged once: is it a real subject that real footage can show, would a curious viewer click it, does it
// fit a pillar, has the channel already done it? Only ideas scoring 7/10 or more become episodes, each tied to the exact
// Wikipedia article the script is written from. This is what stops titles like "What If a Movie Was Recorded by the
// Characters?" (a film genre, not a story) or a China travel video turning into a stagecoach episode.
import { askJson, geminiReady } from "./gemini";

/** "The Most Beautiful places in China#Nature#Explore 😱 | Wonders" -> "The Most Beautiful places in China". Pure. */
export function cleanIdea(t: string): string {
  return String(t ?? "")
    .replace(/^(.{10,}?)\s*#.*$/su, "$1")                               // everything from the first hashtag on is tags
    .replace(/#[\p{L}\p{N}_]+/gu, " ")                                  // hashtags
    .replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu, " ")       // emoji
    .replace(/\s[|｜–—-]\s.*$/u, "")                                     // " | Channel name", " - Official trailer"
    .replace(/[([][^)\]]*(official|trailer|full|episode|ep\.?|part|hd|4k|live)[^)\]]*[)\]]/gi, " ")
    .replace(/\b(#?shorts|viral|trending|must watch|subscribe)\b/gi, " ")
    .replace(/\s+/g, " ").replace(/^[\s,.:;!?'"-]+|[\s,:;'"-]+$/g, "").trim();
}

const STOP = new Set(["what", "when", "where", "which", "while", "would", "could", "should", "there", "their", "about", "after", "before",
  "really", "happens", "happened", "inside", "behind", "every", "never", "only", "real", "footage", "video", "world", "earth's", "worlds",
  "this", "that", "with", "from", "into", "than", "then", "them", "they", "your", "why", "how", "just", "most", "more", "ever", "made"]);
const words = (t: string) => t.toLowerCase().normalize("NFKD").replace(/[^\p{L}\p{N}\s]/gu, " ").split(/\s+/).filter(w => w.length >= 4 && !STOP.has(w));
const stem = (w: string) => w.slice(0, 5);

/** Does the title talk about what the source article is about? A content word of the title (first 5 letters) must appear
 *  in the article's title or its opening. Pure. */
export function onTopic(title: string, src: { title: string; text: string }): boolean {
  const pool = new Set(words(`${src.title} ${src.text.slice(0, 2500)}`).map(stem));
  return words(title).some(w => pool.has(stem(w)));
}

/** Ideas the channel must never make: fiction, films, games, celebrities, news. Checked in code, whatever the model says. */
export const NOT_A_STORY = /\b(movie|movies|film|films|trailer|anime|cartoon|series|season|episode|actor|actress|celebrity|character|characters|game|gaming|minecraft|fortnite|song|music video|meme|prank|reaction|giveaway|unboxing)\b/i;

export interface Pick { idea: string; topic: string; wiki: string; score: number; why: string }

/** One Gemini call: judge the candidates and add a few strong evergreen ideas of its own. Returns picks scoring 7+. */
export async function commission(cands: { idea: string; topic: string }[], pillars: { id: string; name: string }[], done: string[], want: number): Promise<Pick[]> {
  if (!geminiReady()) return [];
  const list = [...new Map(cands.map(c => ({ ...c, idea: cleanIdea(c.idea) })).filter(c => c.idea.length > 6 && !NOT_A_STORY.test(c.idea)).map(c => [c.idea.toLowerCase(), c])).values()].slice(0, 40);
  const ans = await askJson<{ picks: { i: number; idea?: string; subject: string; topic: string; score: number; why: string }[] }>([{ text:
`You are the commissioning editor of Lumora, a premium YouTube channel of short documentaries built ONLY from real footage
(NASA, Wikimedia Commons, Pexels/Pixabay camera footage). Audience: curious people aged 13-55, India first, then the world.
Goal: grow from a new channel to millions of views with Shorts people finish, replay and share, and long videos they watch to the end.

Score each candidate 1-10 as an episode idea:
- 9-10: a concrete, astonishing REAL subject (a place, animal, machine, natural event, structure, body part, historic event) with one
  number or fact that makes people say "wait, what?", easy to show with real footage, relevant to Indians AND people abroad.
- 7-8: solid, specific, visual, true.
- 1-6: vague, abstract, a list of a channel's tags, news/politics/war/religion/celebrity, fiction (films, games, characters),
  needs footage that cannot exist, or too close to what the channel already made.
For each idea you keep, give "subject": the exact title of the ONE English Wikipedia article the script will be written from,
and "topic": one pillar id. Also ADD up to ${want} fresh ideas of your own (use "i": -1 and "idea") that would score 9+, spread
over different pillars, prioritising pillars that have done well.

PILLARS: ${pillars.map(p => `${p.id} (${p.name})`).join(", ")}
ALREADY MADE (do not repeat these subjects): ${done.slice(-60).join("; ") || "none"}
CANDIDATES:
${list.map((c, i) => `${i}. [${c.topic}] ${c.idea}`).join("\n")}

Return JSON: {"picks":[{"i":0,"subject":"...","topic":"...","score":8,"why":"one short reason"}, {"i":-1,"idea":"...","subject":"...","topic":"...","score":9,"why":"..."}]}` }],
    { temperature: 0.4 });
  const ids = new Set(pillars.map(p => p.id)), seen = new Set(done.map(d => d.toLowerCase()));
  const out: Pick[] = [];
  for (const p of ans.picks ?? []) {
    const idea = cleanIdea(p.i >= 0 ? list[p.i]?.idea ?? "" : p.idea ?? p.subject ?? ""), wiki = String(p.subject ?? "").trim();
    if (!idea || !wiki || !ids.has(p.topic) || Number(p.score) < 7 || NOT_A_STORY.test(`${idea} ${wiki}`)) continue;
    if (seen.has(wiki.toLowerCase()) || seen.has(idea.toLowerCase()) || out.some(o => o.wiki.toLowerCase() === wiki.toLowerCase())) continue;
    out.push({ idea, topic: p.topic, wiki, score: Number(p.score), why: String(p.why ?? "") });
  }
  return out.sort((a, b) => b.score - a.score);
}
