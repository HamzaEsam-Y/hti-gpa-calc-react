import { COURSE_CATALOG, STANDARD_COURSE_SCHEDULE } from "../src/engine/catalog.js";
export default function handler(req, res) {
  res.setHeader("Cache-Control", "public, s-maxage=3600");
  res.status(200).json({ courses: COURSE_CATALOG, schedule: STANDARD_COURSE_SCHEDULE });
}
