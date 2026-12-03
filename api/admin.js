// Owner-only: list every student saved on this deployment (name, email, last update, full saved data).
import { readSession, isAdmin, redis, ENV, dbReady } from "./_lib.js";
export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  const u = readSession(req);
  if (!u) return res.status(401).json({ error: "not signed in" });
  if (!isAdmin(u)) return res.status(403).json({ error: "not allowed" });
  if (req.method !== "GET") return res.status(405).json({ error: "GET only" });
  if (!dbReady()) return res.status(503).json({ error: "database not configured" });
  try {
    const keys = []; let cursor = "0";
    do {
      const [next, batch] = await redis(["SCAN", cursor, "MATCH", ENV + ":user:*", "COUNT", 200]);
      cursor = String(next); keys.push(...batch);
    } while (cursor !== "0" && keys.length < 5000);
    const students = [];
    for (let i = 0; i < keys.length; i += 50) {
      const part = keys.slice(i, i + 50);
      const vals = await redis(["MGET", ...part]);
      vals.forEach((v) => { if (!v) return; try { const r = JSON.parse(v); students.push({ email: r.email, name: r.name, updatedAt: r.updatedAt, auto: !!r.auto, data: r.data }); } catch {} });
    }
    students.sort((a, b) => String(b.updatedAt || "").localeCompare(String(a.updatedAt || "")));
    res.status(200).json({ count: students.length, students });
  } catch (e) { res.status(500).json({ error: "storage error" }); }
}
