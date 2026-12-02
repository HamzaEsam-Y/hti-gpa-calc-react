// Catalog search (port of ui.js searchCourseCatalog / searchCourseCatalogRaw)
import { COURSE_CATALOG, normalizeSearchText, stripArabicPrefix } from "./catalog.js";

function raw(catalog, rawQuery) {
  const nq = normalizeSearchText(rawQuery);
  const cq = nq.replace(/\s+/g, "");
  if (!nq) return catalog.slice(0, 10);
  const words = nq.split(/\s+/).filter(Boolean);
  return catalog.filter((c) => {
    const nc = normalizeSearchText(c.code), cc = nc.replace(/\s+/g, "");
    const nca = normalizeSearchText(c.codeAr || ""), cca = nca.replace(/\s+/g, "");
    const na = normalizeSearchText(c.nameAr), ne = normalizeSearchText(c.nameEn);
    if (nc.includes(nq) || cc.includes(cq) || nca.includes(nq) || cca.includes(cq) || na.includes(nq) || ne.includes(nq)) return true;
    const full = `${na} ${ne} ${nc} ${nca}`;
    const tw = full.split(/\s+/).filter(Boolean).map((w) => stripArabicPrefix(w));
    return words.every((w) => {
      const s = stripArabicPrefix(w);
      return full.includes(w) || full.includes(s) || tw.some((t) => t.includes(s));
    });
  });
}

export function searchCourseCatalog(rawQuery, catalog = COURSE_CATALOG) {
  const res = raw(catalog, rawQuery);
  const q = normalizeSearchText(rawQuery).replace(/\s+/g, "");
  if (!q) return res;
  const looksLikeCode = /^[a-z\u0621-\u064A]{1,3}\d{3}$/.test(q);
  const rank = (c) => {
    const code = normalizeSearchText(c.code).replace(/\s+/g, "");
    const codeAr = normalizeSearchText(c.codeAr || "").replace(/\s+/g, "");
    if (code === q || codeAr === q) return 0;
    if (code.startsWith(q) || codeAr.startsWith(q)) return 1;
    if (code.includes(q) || codeAr.includes(q)) return 2;
    return 3;
  };
  let out = res;
  if (looksLikeCode) {
    const exact = res.filter((c) => rank(c) < 3);
    if (exact.length) out = exact;
  }
  return out.map((c, i) => ({ c, i, r: rank(c) })).sort((x, y) => x.r - y.r || x.i - y.i).map((x) => x.c);
}
