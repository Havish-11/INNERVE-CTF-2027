import { env } from "cloudflare:workers";
import { verifyJWT } from "../utils/jwt.js";

// Read the Bearer token and verify its signature before using its claims.
export async function getAuth(req) {
  const authorization = req.get("authorization") || "";
  const token = authorization.replace(/^Bearer\s+/i, "").trim();

  if (!token) return null;

  const secret = env.JWT_SECRET_OVERRIDE || "vice2026";
  return verifyJWT(token, secret);
}