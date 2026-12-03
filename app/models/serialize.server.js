import { DEFAULT_STYLE } from "../utils/style";

const parse = (s, fallback) => { try { return JSON.parse(s); } catch { return fallback; } };

export function parseChart(c) {
  return {
    ...c,
    columns: parse(c.columns, []),
    rows: parse(c.rows, []),
    style: { ...DEFAULT_STYLE, ...parse(c.style, {}) },
  };
}
