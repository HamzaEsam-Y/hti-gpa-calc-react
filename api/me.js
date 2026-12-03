import { readSession } from "./_lib.js";
export default function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  const u = readSession(req);
  if (!u) return res.status(401).json({ user: null });
  res.status(200).json({ user: { name: u.name, email: u.email, picture: u.picture } });
}
