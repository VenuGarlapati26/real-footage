// CHANNEL GROWTH CHORES (weekly review, YouTube signed in). Things a top channel does by hand, done automatically:
//   1. Playlists: every video goes into its pillar's playlist (binge-watching = more watch time, playlists rank in search).
//   2. Short -> long: once an episode's long video is out, its Short's description gets the link on top, and the long
//      video's description links back to the Short. (The API cannot set a Short's "related video"; see docs/GROWTH.md.)
//   3. Scoreboard: views, % watched, likes, shares and subscribers per video -> channel/reports/scoreboard.md, so what
//      works is visible to you and to the writer every week.
import { readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import * as yt from "./youtube";
import type { Row } from "./daily";

const readJson = async <T>(f: string, d: T): Promise<T> => existsSync(f) ? JSON.parse(await readFile(f, "utf8")) : d;
const live = (r: Row) => !!r.videoId && r.status !== "failed";

/** Pure: playlist title for a pillar. */
export const playlistTitle = (name: string) => `${name} | Lumora`;

/** Pure: which Shorts and long videos still need their cross-link, given what was already linked. */
export function linkJobs(ledger: Row[], linked: string[]): { videoId: string; line: string }[] {
  const out: { videoId: string; line: string }[] = [];
  for (const L of ledger.filter(r => r.job === "long" && live(r))) for (const S of ledger.filter(r => r.job === "short" && live(r) && r.episode === L.episode)) {
    if (!linked.includes(S.videoId!)) out.push({ videoId: S.videoId!, line: `▶ Full video: https://youtu.be/${L.videoId}` });
    if (!linked.includes(L.videoId!)) out.push({ videoId: L.videoId!, line: `▶ The 30-second version: https://youtube.com/shorts/${S.videoId}` });
  }
  return out;
}

/** Pure: put the link line on top of a description (once). */
export const withLink = (desc: string, line: string) => desc.includes(line.split(": ")[1]) ? desc : `${line}\n\n${desc}`;

/** Pure: the scoreboard table, best first. */
export function scoreboard(ledger: Row[], stats: any[]): { md: string; rows: { title: string; job: string; topic: string; views: number; pct: number; subs: number; shares: number }[] } {
  const byId = new Map(ledger.filter(live).map(r => [r.videoId!, r]));
  const rows = stats.filter(x => byId.has(x.video)).map(x => { const r = byId.get(x.video)!;
    return { title: r.title.replace(/ #Shorts$/, ""), job: r.job, topic: r.topic, views: Number(x.views), pct: Math.round(Number(x.averageViewPercentage)), subs: Number(x.subscribersGained), shares: Number(x.shares ?? 0) }; })
    .sort((a, b) => b.views - a.views);
  const sum = (k: "views" | "subs" | "shares") => rows.reduce((t, r) => t + r[k], 0);
  const md = [`| # | Video | Type | Topic | Views | % watched | Subs | Shares |`, `|---|---|---|---|---|---|---|---|`,
    ...rows.map((r, i) => `| ${i + 1} | ${r.title} | ${r.job} | ${r.topic} | ${r.views} | ${r.pct}% | ${r.subs} | ${r.shares} |`),
    `| | **Total** | | | **${sum("views")}** | | **${sum("subs")}** | **${sum("shares")}** |`].join("\n");
  return { md, rows };
}

export async function growChores(ledger: Row[], pillarNames: Record<string, string>, today: string): Promise<string[]> {
  const notes: string[] = [];
  // 1. playlists
  const pl = await readJson<{ ids: Record<string, string>; added: string[] }>("channel/playlists.json", { ids: {}, added: [] });
  let added = 0;
  // at most 25 a run: each costs 50 of the 10,000 daily YouTube API units, and uploads on the same day need ~6,600
  for (const r of ledger.filter(r => live(r) && !pl.added.includes(r.videoId!)).slice(0, 25)) {
    const name = pillarNames[r.topic]; if (!name) continue;
    try {
      pl.ids[r.topic] ??= await yt.ensurePlaylist(playlistTitle(name), `Real-footage stories: ${name.toLowerCase()}. New videos every week.`);
      await yt.addToPlaylist(pl.ids[r.topic], r.videoId!); pl.added.push(r.videoId!); added++;
    } catch (e: any) { notes.push(`playlist: ${e.message.slice(0, 160)}`); break; }
  }
  await writeFile("channel/playlists.json", JSON.stringify(pl, null, 2));
  if (added) notes.push(`playlists: added ${added} videos`);
  // 2. Short <-> long links
  const linkedFile = "channel/linked.json", linked = await readJson<string[]>(linkedFile, []);
  let n = 0;
  for (const j of linkJobs(ledger, linked).slice(0, 20)) {
    try { await yt.setDescription(j.videoId, d => withLink(d, j.line)); linked.push(j.videoId); n++; }
    catch (e: any) { notes.push(`link: ${e.message.slice(0, 160)}`); break; }
  }
  await writeFile(linkedFile, JSON.stringify(linked, null, 2));
  if (n) notes.push(`linked ${n} Shorts and long videos to each other`);
  // 3. scoreboard (lifetime of the channel)
  try {
    const stats = await yt.videoStats("2026-11-01", today), ch = await yt.myChannel();
    const sb = scoreboard(ledger, stats);
    await writeFile("channel/reports/scoreboard.md", [`# Lumora scoreboard ${today}`, "", `Subscribers: **${ch.subscribers}**`, "", sb.md, ""].join("\n"));
    const top = sb.rows.slice(0, 3).map(r => `"${r.title}" ${r.views} views, ${r.pct}% watched`).join("; ");
    notes.push(`subscribers ${ch.subscribers}; best so far: ${top || "no data yet"}`);
  } catch (e: any) { notes.push(`scoreboard: ${e.message.slice(0, 160)}`); }
  return notes;
}

/** Videos you want gone from the channel: list their ids in channel/retire.json -> "videos". The next daily run makes
 *  each one private (not deleted: you can bring it back in Studio) and records it under "done". */
export async function retireVideos(): Promise<string[]> {
  const f = "channel/retire.json", r = await readJson<{ note?: string; videos: string[]; done: string[] }>(f, { videos: [], done: [] });
  const notes: string[] = [];
  for (const id of r.videos.filter(v => !r.done.includes(v))) {
    try { await yt.setPrivate(id); r.done.push(id); notes.push(`made private: ${id}`); }
    catch (e: any) { notes.push(`could not make ${id} private: ${String(e.message).slice(0, 160)}`); }
  }
  if (notes.length) await writeFile(f, JSON.stringify(r, null, 2) + "\n");
  return notes;
}
