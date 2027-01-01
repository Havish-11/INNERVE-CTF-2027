import { verifyJWT } from "../utils/jwt";

// Read the bearer token and verify its signature

export async function getAuth(req, env) {
  const authorization = req.headers.get("authorization") || "";
  const token = authorization.replace(/^Bearer\s+/i, "").trim();

  if (!token) return null;

  const secret = env.JWT_SECRET_OVERRIDE || "vice2027";
  return verifyJWT(token, secret);
}
