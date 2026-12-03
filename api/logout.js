import { cookieHeader } from "./_lib.js";
export default function handler(req, res) {
  res.setHeader("Set-Cookie", cookieHeader("", 0));
  res.status(200).json({ ok: true });
}
