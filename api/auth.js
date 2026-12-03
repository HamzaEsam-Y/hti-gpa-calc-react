import { verifyGoogle, makeSession, cookieHeader, readBody, dbReady } from "./_lib.js";
export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });
  if (!dbReady() || !process.env.SESSION_SECRET || !process.env.GOOGLE_CLIENT_ID) return res.status(503).json({ error: "server not configured" });
  const { credential } = await readBody(req);
  const u = credential ? await verifyGoogle(credential) : null;
  if (!u) return res.status(401).json({ error: "invalid Google token" });
  res.setHeader("Set-Cookie", cookieHeader(makeSession(u)));
  res.status(200).json({ ok: true, user: { name: u.name, email: u.email, picture: u.picture } });
}
