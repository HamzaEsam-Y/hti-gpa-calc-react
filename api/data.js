// GET: the signed-in student's saved data (data:null when none yet). PUT: replace it.
// PUT {data, importOnly:true} only writes when nothing is stored yet (used by the one-time Firebase import).
import { readSession, loadUser, saveUser, readBody, dbReady } from "./_lib.js";
export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  const u = readSession(req);
  if (!u) return res.status(401).json({ error: "not signed in" });
  if (!dbReady()) return res.status(503).json({ error: "database not configured" });
  try {
    if (req.method === "GET") {
      const rec = await loadUser(u.sub);
      return res.status(200).json({ data: rec ? rec.data : null, updatedAt: rec ? rec.updatedAt : null });
    }
    if (req.method === "PUT") {
      const { data, importOnly, auto } = await readBody(req);
      if (!data || typeof data !== "object" || Array.isArray(data)) return res.status(400).json({ error: "data must be an object" });
      if (JSON.stringify(data).length > 900000) return res.status(413).json({ error: "too large" });
      const cur = await loadUser(u.sub);
      if (importOnly && cur && cur.data && !cur.auto) return res.status(409).json({ error: "already has data" });
      await saveUser(u.sub, { email: u.email, name: u.name, data, auto: auto === true && !(cur && cur.data && !cur.auto), updatedAt: new Date().toISOString() });
      return res.status(200).json({ ok: true });
    }
    res.status(405).json({ error: "GET or PUT" });
  } catch (e) { res.status(500).json({ error: "storage error" }); }
}
