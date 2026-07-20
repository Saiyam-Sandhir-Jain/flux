// utils/pageRange.js
//
// Shared by every PDF node that takes a page-range field (Remove/Extract/
// Rotate/Crop). One parser, reused, instead of each node writing its own.
// Input is 1-indexed like a human would type ("1,3-5"), output is
// 0-indexed page numbers like pdf-lib expects. Blank spec = every page.

export function parsePageRange(spec, totalPages) {
  const all = Array.from({ length: totalPages }, (_, i) => i);
  if (!spec || !spec.trim()) return all;

  const out = new Set();
  for (const part of spec.split(',')) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    if (trimmed.includes('-')) {
      const [a, b] = trimmed.split('-').map((n) => parseInt(n, 10));
      if (Number.isNaN(a) || Number.isNaN(b)) continue;
      for (let i = Math.min(a, b); i <= Math.max(a, b); i++) out.add(i - 1);
    } else {
      const n = parseInt(trimmed, 10);
      if (!Number.isNaN(n)) out.add(n - 1);
    }
  }
  return Array.from(out)
    .filter((i) => i >= 0 && i < totalPages)
    .sort((a, b) => a - b);
}
