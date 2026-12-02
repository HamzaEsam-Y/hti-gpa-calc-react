import { GRADE_POINTS, ALL_BATCHES, SEMESTER_CONFIGS } from "../src/engine/config.js";
export default function handler(req, res) {
  res.setHeader("Cache-Control", "public, s-maxage=3600");
  res.status(200).json({ gradePoints: GRADE_POINTS, batches: ALL_BATCHES, semesters: SEMESTER_CONFIGS });
}
