// Run with: npm start
import express from "express";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { handle } from "./src/app.js";

const read = (f) => readFileSync(new URL(f, import.meta.url), "utf8");

// Hosts set real environment variables; .dev.vars is the local fallback
let env = process.env;
if (!env.VAULT_KEY) {
  env = Object.fromEntries(read("./.dev.vars").trim().split("\n").map((l) => {
    const i = l.indexOf("=");
    return [l.slice(0, i), l.slice(i + 1)];
  }));
}
if (!env.VAULT_KEY || !env.FLAG) throw new Error("Set VAULT_KEY and FLAG");

const messages = JSON.parse(read("./src/messages.json"));
const teams = new Set(JSON.parse(read("./src/teams.json")));

// 50 requests per 10 s for each team
const hits = new Map();
const allow = async (team) => {
  const now = Date.now();
  let h = hits.get(team);
  if (!h || now - h.start >= 10000) hits.set(team, (h = { start: now, n: 0 }));
  return ++h.n <= 50;
};

const app = express();
app.use(express.static(fileURLToPath(new URL("./public", import.meta.url))));
app.use("/api", express.text({ type: "*/*", limit: "1kb" }));
app.use("/api", async (req, res) => {
  const request = new Request("http://server" + req.originalUrl, {
    method: req.method,
    headers: req.headers,
    body: req.method === "POST" ? req.body || "" : undefined,
  });
  const out = await handle(request, { messages, teams, key: env.VAULT_KEY, flag: env.FLAG, allow });
  res.status(out.status).set(Object.fromEntries(out.headers)).send(await out.text());
});

const port = process.env.PORT || 8787;
app.listen(port, "0.0.0.0", () => console.log("Vice Leaks on port", port));