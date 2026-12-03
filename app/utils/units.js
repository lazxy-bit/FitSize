// Converts every number inside a text cell, e.g. "86-91" CM -> "33.9-35.8" IN.
export function convertValue(text, from, to) {
  if (from === to) return text;
  const factor = from === "CM" ? 1 / 2.54 : 2.54;
  return String(text).replace(/\d+(?:\.\d+)?/g, (n) => {
    const v = parseFloat(n) * factor;
    return String(v >= 10 ? Math.round(v * 10) / 10 : Math.round(v * 100) / 100);
  });
}
