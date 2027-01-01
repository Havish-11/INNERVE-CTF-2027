import { Router } from "express";
import { env } from "cloudflare:workers";
import { hashPassword, randomPromoCode } from "../utils/response.js";
import { signJWT } from "../utils/jwt.js";

const DEFAULT_JWT_SECRET = "vice2026";

export const authRouter = Router({ caseSensitive: true, strict: true });

authRouter.post("/register", async (req, res) => {
  const { username, password } = req.body;

  if (typeof username !== "string" || typeof password !== "string" ||
      !username.trim() || !password || username.length > 64 || password.length > 256) {
    return res.status(400).json({ error: "username and password required" });
  }

  const cleanUsername = username.trim();
  const existing = await env.DB.prepare(
    "SELECT id FROM users WHERE username = ?"
  ).bind(cleanUsername).first();

  if (existing) return res.status(409).json({ error: "username taken" });

  const passwordHash = await hashPassword(password);
  const startBalance = Number(env.START_BALANCE ?? 1000);

  const insert = await env.DB.prepare(
    'INSERT INTO users (username, password_hash, balance, role) VALUES (?, ?, ?, "user")'
  ).bind(cleanUsername, passwordHash, startBalance).run();

  const userId = insert.meta.last_row_id;
  const promoCode = randomPromoCode();

  await env.DB.prepare(
    "INSERT INTO promo_codes (user_id, code, used, used_at) VALUES (?, ?, 0, NULL)"
  ).bind(userId, promoCode).run();

  const token = await signJWT(
    { sub: userId, username: cleanUsername, role: "user" },
    env.JWT_SECRET_OVERRIDE || DEFAULT_JWT_SECRET
  );

  return res.json({ token, balance: startBalance });
});

authRouter.post("/login", async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) return res.status(400).json({ error: "username and password required" });

  const passwordHash = await hashPassword(password);
  const user = await env.DB.prepare(
    "SELECT id, role FROM users WHERE username = ? AND password_hash = ?"
  ).bind(username.trim(), passwordHash).first();

  if (!user) return res.status(401).json({ error: "invalid credentials" });

  const token = await signJWT(
    { sub: user.id, username: username.trim(), role: user.role },
    env.JWT_SECRET_OVERRIDE || DEFAULT_JWT_SECRET
  );

  return res.json({ token });
});