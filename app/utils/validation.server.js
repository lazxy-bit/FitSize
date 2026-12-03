import { CATEGORIES } from "./templates";
import { DEFAULT_STYLE, FONT_STACKS, TABLE_STYLES } from "./style";

const HEX = /^#[0-9a-fA-F]{6}$/;
const ID = /^[a-z0-9_]{1,24}$/;
export const PRODUCT_GID = /^gid:\/\/shopify\/Product\/\d+$/;
const str = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export function validateChartInput(raw) {
  const errors = [];
  let input;
  try { input = JSON.parse(raw); } catch { return { errors: ["Invalid form data."], data: null }; }
  if (!input || typeof input !== "object") return { errors: ["Invalid form data."], data: null };

  const name = str(input.name, 80);
  if (!name) errors.push("Chart name is required (max 80 characters).");

  const unit = input.unit === "IN" ? "IN" : "CM";
  const category = CATEGORIES.includes(input.category) ? input.category : "CUSTOM";

  const cols = Array.isArray(input.columns) ? input.columns : [];
  if (cols.length < 1 || cols.length > 12) errors.push("A chart needs between 1 and 12 columns.");
  const seen = new Set();
  const columns = cols.slice(0, 12).map((c, i) => {
    const id = typeof c?.id === "string" && ID.test(c.id) && !seen.has(c.id) ? c.id : `c${i}x`;
    seen.add(id);
    const label = str(c?.label, 30);
    if (!label) errors.push(`Column ${i + 1} needs a label.`);
    return { id, label, type: c?.type === "size" ? "size" : "measure" };
  });

  const rws = Array.isArray(input.rows) ? input.rows : [];
  if (rws.length < 1 || rws.length > 40) errors.push("A chart needs between 1 and 40 rows.");
  const rows = rws.slice(0, 40).map((r, i) => ({
    id: typeof r?.id === "string" && ID.test(r.id) ? r.id : `r${i}x`,
    cells: Object.fromEntries(columns.map((c) => [c.id, str(r?.cells?.[c.id], 30)])),
  }));

  const s = input.style || {};
  const style = {
    headerBg: HEX.test(s.headerBg) ? s.headerBg : DEFAULT_STYLE.headerBg,
    headerText: HEX.test(s.headerText) ? s.headerText : DEFAULT_STYLE.headerText,
    accent: HEX.test(s.accent) ? s.accent : DEFAULT_STYLE.accent,
    font: FONT_STACKS[s.font] ? s.font : DEFAULT_STYLE.font,
    tableStyle: TABLE_STYLES.includes(s.tableStyle) ? s.tableStyle : DEFAULT_STYLE.tableStyle,
  };

  const howToMeasure = str(input.howToMeasure, 2000);
  if (errors.length) return { errors, data: null };
  return {
    errors,
    data: {
      name, category, unit, columns, rows, style, howToMeasure,
      templateKey: typeof input.templateKey === "string" ? input.templateKey.slice(0, 40) : null,
      recommendEnabled: input.recommendEnabled === true,
      status: input.status === "ACTIVE" ? "ACTIVE" : "DRAFT",
    },
  };
}

export function validateSettingsInput(form) {
  const errors = [];
  const buttonText = str(form.get("buttonText"), 30);
  if (!buttonText) errors.push("Button text is required (max 30 characters).");
  const primaryColor = String(form.get("primaryColor") || "");
  if (!HEX.test(primaryColor)) errors.push("Button color must be a hex color like #111111.");
  const defaultUnit = form.get("defaultUnit") === "IN" ? "IN" : "CM";
  const fontFamily = FONT_STACKS[form.get("fontFamily")] ? form.get("fontFamily") : "inherit";
  return { errors, data: { buttonText, primaryColor, defaultUnit, fontFamily } };
}
