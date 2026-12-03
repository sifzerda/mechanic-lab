export function uniqueWarnings(warnings) {
  const seen = new Set();
  return warnings.filter(w => { if (seen.has(w.id)) return false; seen.add(w.id); return true; });
}
