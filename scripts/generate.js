// Usage: npm run generate -- 300 100   (pages, teams)
import { writeFileSync, existsSync } from "node:fs";
import { randomBytes, randomInt } from "node:crypto";

const pages = Number(process.argv[2] || 30);
const total = pages * 20;
const pick = (a) => a[randomInt(a.length)];

// 33 bytes -> 44 base64 chars, no padding
const key = "VC-VAULT-" + randomBytes(12).toString("hex");
const b64 = Buffer.from(key).toString("base64");
const chunks = [0, 6, 12, 18, 24, 29, 34, 39].map((s, i, a) => b64.slice(s, a[i + 1]));

const people = ["Lucia", "Jason", "Cal", "Raul", "Boobie", "Brian", "Dre"];
const openers = ["yo", "ok so", "listen", "lol", "babe", "real talk", "bro", "heads up"];
const lines = [
  "you still at the marina?", "gas station on 5th is hot", "who took my sunglasses",
  "the gator is back in the pool", "call me when you land", "that boat is not paid for",
  "keys are under the mat", "vault talk stays off this phone", "tacos after?",
  "cops all over Vice Beach", "part of me wants to quit", "bring the other bag",
];

const msgs = Array.from({ length: total }, (_, i) => ({
  id: i + 1,
  from: pick(people),
  text: `${pick(openers)}, ${pick(lines)}`,
  ts: new Date(Date.UTC(2026, 0, 1) + i * 7 * 60000).toISOString(),
}));

const used = new Set();
const place = (i, from, text) => { used.add(i); Object.assign(msgs[i], { from, text }); };
const freeSlot = () => { let i; do i = randomInt(total); while (used.has(i)); return i; };

// Real fragments: one in each eighth of the stream, part numbers shuffled
const order = [0, 1, 2, 3, 4, 5, 6, 7];
for (let i = 7; i > 0; i--) { const j = randomInt(i + 1); [order[i], order[j]] = [order[j], order[i]]; }
const span = Math.floor(total / 8);
order.forEach((part, s) => place(s * span + randomInt(span), "Jason", `[part ${part + 1}/8] ${chunks[part]}`));

// Decoys: wrong format from Jason, right format from look-alike senders
const junk = () => randomBytes(5).toString("base64").slice(0, 6);
const bad = [(n) => `[part ${n}/9]`, (n) => `[pt ${n}/8]`, (n) => `(part ${n}/8)`, (n) => `[part ${n} of 8]`];
for (let d = 0; d < 24; d++) {
  const n = 1 + (d % 8);
  if (d % 3 === 0) place(freeSlot(), pick(["Jas0n", "Jason_"]), `[part ${n}/8] ${junk()}`);
  else place(freeSlot(), "Jason", `${pick(bad)(n)} ${junk()}`);
}

// Tokens are kept between runs; delete src/teams.json to reissue them
if (!existsSync("src/teams.json")) {
  const tokens = Array.from({ length: Number(process.argv[3] || 100) }, () => randomBytes(8).toString("hex"));
  writeFileSync("src/teams.json", JSON.stringify(tokens));
  writeFileSync("teams.csv", "team,token\n" + tokens.map((t, i) => `${i + 1},${t}`).join("\n"));
}
writeFileSync("src/messages.json", JSON.stringify(msgs));
writeFileSync(".dev.vars", `VAULT_KEY=${key}\nFLAG=${process.env.FLAG || "flag{demo_flag}"}\n`);
console.log(`${total} messages, ${pages} pages. Key and flag written to .dev.vars`);