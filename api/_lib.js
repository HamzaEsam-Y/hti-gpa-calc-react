// Shared helpers for the Node API: signed session cookie, Google ID-token check, Redis (Upstash REST) storage.
import crypto from "node:crypto";

const COOKIE = "gpa_session";
const MAX_AGE = 60 * 60 * 24 * 30;
const secret = () => process.env.SESSION_SECRET || "";
// Preview and production share one database, so keys are namespaced by deployment environment
// and sessions are bound to it: a preview cookie is never valid in production and the reverse.
export const ENV = process.env.VERCEL_ENV === "production" ? "production" : "preview";

const b64 = (b) => Buffer.from(b).toString("base64url");
const sign = (p) => crypto.createHmac("sha256", secret()).update(p).digest("base64url");

export function makeSession(user) {
  const body = b64(JSON.stringify({ ...user, env: ENV, exp: Date.now() + MAX_AGE * 1000 }));
  return body + "." + sign(body);
}
export function readSession(req) {
  if (!secret()) return null;
  const m = (req.headers.cookie || "").match(new RegExp("(?:^|; )" + COOKIE + "=([^;]+)"));
  if (!m) return null;
  const [body, sig] = m[1].split(".");
  if (!body || !sig) return null;
  const want = sign(body);
  if (sig.length !== want.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(want))) return null;
  try {
    const u = JSON.parse(Buffer.from(body, "base64url").toString());
    return u.exp > Date.now() && u.sub && u.env === ENV ? u : null;
  } catch { return null; }
}
export function cookieHeader(value, maxAge = MAX_AGE) {
  return `${COOKIE}=${value}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;
}

export async function verifyGoogle(credential) {
  const r = await fetch("https://oauth2.googleapis.com/tokeninfo?id_token=" + encodeURIComponent(credential));
  if (!r.ok) return null;
  const t = await r.json();
  if (t.aud !== process.env.GOOGLE_CLIENT_ID) return null;
  if (!["accounts.google.com", "https://accounts.google.com"].includes(t.iss)) return null;
  if (t.email_verified !== "true" && t.email_verified !== true) return null;
  if (Number(t.exp) * 1000 < Date.now()) return null;
  return { sub: t.sub, email: t.email, name: t.name || "", picture: t.picture || "" };
}

const redisUrl = () => process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const redisToken = () => process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
export async function redis(cmd) {
  const r = await fetch(redisUrl(), {
    method: "POST", headers: { Authorization: "Bearer " + redisToken(), "Content-Type": "application/json" },
    body: JSON.stringify(cmd),
  });
  const j = await r.json();
  if (j.error) throw new Error(j.error);
  return j.result;
}
export const dbReady = () => !!(redisUrl() && redisToken());
export async function loadUser(sub) {
  const v = await redis(["GET", ENV + ":user:" + sub]);
  return v ? JSON.parse(v) : null;
}
export async function saveUser(sub, rec) { await redis(["SET", ENV + ":user:" + sub, JSON.stringify(rec)]); }

export async function readBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  let s = ""; for await (const c of req) s += c;
  try { return JSON.parse(s || "{}"); } catch { return {}; }
}

// Site owner only: Google accounts (verified by Google at sign-in) allowed to open the admin page.
export const ADMIN_EMAILS = ["hamzaesamyosry@gmail.com", "hamzayosry16@gmail.com"];
export const isAdmin = (u) => !!u && ADMIN_EMAILS.includes(String(u.email || "").toLowerCase());
