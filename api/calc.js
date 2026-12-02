import { computeAll } from "../src/engine/recalc.js";
export default function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "POST a saved state (hti_gpa_state_v2 format)" });
  const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
  if (!body || typeof body !== "object" || !body.allYearsCourses) return res.status(400).json({ error: "allYearsCourses is required" });
  res.status(200).json(computeAll(body));
}
