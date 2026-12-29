// Organizer only. Usage: BASE=https://your.workers.dev npm run solve
const BASE = process.env.BASE || "http://localhost:8787";
import { readFileSync } from "node:fs";
const TOKEN = process.env.TOKEN || JSON.parse(readFileSync("src/teams.json", "utf8"))[0];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function call(path, init) {
  for (;;) {
    const res = await fetch(BASE + path, { ...init, headers: { "X-Team-Token": TOKEN } });
    if (res.status !== 429) return res.json();
    await sleep(1000 * Number(res.headers.get("Retry-After") || 10));
  }
}

const parts = [];
let cursor = null;
do {
  const page = await call("/api/messages" + (cursor ? `?cursor=${encodeURIComponent(cursor)}` : ""));
  for (const m of page.messages) {
    const hit = m.from === "Jason" && m.text.match(/^\[part ([1-8])\/8\] (\S+)$/);
    if (hit) parts[hit[1] - 1] = hit[2];
  }
  cursor = page.next;
  await sleep(210);
} while (cursor);

const key = Buffer.from(parts.join(""), "base64").toString();
console.log("key:", key);
console.log(await call("/api/vault", { method: "POST", body: JSON.stringify({ key }) }));