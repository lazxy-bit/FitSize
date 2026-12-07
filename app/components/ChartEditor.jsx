import { useState } from "react";
import { Link } from "react-router";
import ChartPreview from "./ChartPreview";
import { canUseTemplate, PLANS } from "../utils/plans";
import { blankChart, CATEGORIES, TEMPLATES, templateToChart } from "../utils/templates";
import { DEFAULT_STYLE, FONT_LABELS, TABLE_STYLES } from "../utils/style";

const uid = (p) => p + Math.random().toString(36).slice(2, 8).replace(/[^a-z0-9]/g, "0");

const AUDIENCES = [
  { key: "MENS", label: "Men", hint: "Chest, Waist, Hips, Length" },
  { key: "WOMENS", label: "Women", hint: "Bust, Waist, Hips, Bra" },
  { key: "KIDS", label: "Kids", hint: "Age, Height, Chest, Waist" },
  { key: "SHOES", label: "Shoes", hint: "Foot Length, US, UK, EU" },
  { key: "ACCESSORIES", label: "Accessories", hint: "Rings, Belts, Hats" },
  { key: "PETS", label: "Pets & Animals", hint: "Dogs, Cats, Collars & Harnesses" },
];

const PET_SUBCATEGORIES = [
  { key: "dog_clothing", label: "Dogs", hint: "Neck, Chest, Back Length, Weight" },
  { key: "cat_clothing", label: "Cats", hint: "Neck, Chest, Body Length, Weight" },
  { key: "pet_collars", label: "Other Animals / Collars", hint: "Neck, Chest Girth, Strap Width" },
];

export default function ChartEditor({ initial, isNew, plan, errors, saving, onSave }) {
  const caps = PLANS[plan];
  const [chart, setChart] = useState({ ...initial, style: { ...DEFAULT_STYLE, ...(initial.style || {}) } });
  const [audience, setAudience] = useState(initial.category && initial.category !== "CUSTOM" ? initial.category : "");
  const set = (patch) => setChart((c) => ({ ...c, ...patch }));
  const setStyle = (patch) => setChart((c) => ({ ...c, style: { ...c.style, ...patch } }));

  const addColumn = () => {
    const id = uid("c");
    setChart((c) => ({
      ...c,
      columns: [...c.columns, { id, label: "New column", type: "measure" }],
      rows: c.rows.map((r) => ({ ...r, cells: { ...r.cells, [id]: "" } })),
    }));
  };

  const removeColumn = (id) =>
    setChart((c) =>
      c.columns.length <= 1
        ? c
        : {
            ...c,
            columns: c.columns.filter((x) => x.id !== id),
            rows: c.rows.map((r) => {
              const cells = { ...r.cells };
              delete cells[id];
              return { ...r, cells };
            }),
          },
    );

  const moveColumn = (index, dir) => {
    const target = index + dir;
    if (target < 0 || target >= chart.columns.length) return;
    const cols = [...chart.columns];
    const [item] = cols.splice(index, 1);
    cols.splice(target, 0, item);
    set({ columns: cols });
  };

  const updateColumn = (id, patch) =>
    set({ columns: chart.columns.map((c) => (c.id === id ? { ...c, ...patch } : c)) });

  const addRow = () =>
    set({
      rows: [
        ...chart.rows,
        { id: uid("r"), cells: Object.fromEntries(chart.columns.map((c) => [c.id, ""])) },
      ],
    });

  const removeRow = (id) =>
    chart.rows.length > 1 && set({ rows: chart.rows.filter((r) => r.id !== id) });

  const setCell = (rid, cid, v) =>
    set({
      rows: chart.rows.map((r) =>
        r.id === rid ? { ...r, cells: { ...r.cells, [cid]: v } } : r,
      ),
    });

  const applyTemplate = (tpl) => {
    const next = templateToChart(tpl);
    setChart({ ...next, style: { ...DEFAULT_STYLE, ...(next.style || {}) } });
  };

  const save = (status) => onSave({ ...chart, status });

  return (
    <div className="fs-page-wrap">
      <div className="fs-page-container">
        <header className="fs-page-header">
          <div>
            <p className="fs-eyebrow">
              <Link to="/app/charts" className="fs-link" style={{ fontSize: 11, letterSpacing: "0.18em" }}>
                ← MY SIZE CHARTS
              </Link>
            </p>
            <h1 className="fs-page-title">
              {isNew ? "Create Size Chart" : chart.name || "Edit Size Chart"}
            </h1>
            <p className="fs-page-subtitle">
              Tailor measurements, styling, and storefront preview in real time.
            </p>
          </div>
          <div className="fs-header-actions">
            <button
              type="button"
              className="fs-btn"
              disabled={saving}
              onClick={() => save("DRAFT")}
            >
              {saving ? "Saving..." : "Save as Draft"}
            </button>
            <button
              type="button"
              className="fs-btn fs-btn--primary"
              disabled={saving}
              onClick={() => save("ACTIVE")}
            >
              {saving ? "Saving..." : "Save & Activate"}
            </button>
          </div>
        </header>

        {errors?.length ? (
          <div className="fs-banner fs-banner--error" role="alert">
            <div>
              <strong>Please fix the following:</strong> {errors.join(" · ")}
            </div>
          </div>
        ) : null}

        {isNew ? (
          <>
            <section className="fs-card">
              <h2 className="fs-card-title" style={{ marginBottom: 4 }}>
                Who are you creating this size chart for?
              </h2>
              <p className="fs-muted" style={{ margin: "0 0 14px" }}>
                Select an audience to tailor your category and recommended templates.
              </p>
              <div className="fs-filter-pills">
                {AUDIENCES.map((a) => (
                  <button
                    key={a.key}
                    type="button"
                    className={`fs-pill ${audience === a.key ? "fs-pill--active" : ""}`}
                    onClick={() => {
                      setAudience(a.key);
                      set({ category: a.key });
                    }}
                  >
                    {a.label}
                  </button>
                ))}
              </div>
              {audience === "PETS" ? (
                <div style={{ marginTop: 14, paddingTop: 14, borderTop: "1px solid rgba(41,37,31,0.1)" }}>
                  <div className="fs-field-label" style={{ marginBottom: 8 }}>Pet Subcategory (Pro)</div>
                  <div className="fs-filter-pills">
                    {PET_SUBCATEGORIES.map((sub) => {
                      const tpl = TEMPLATES.find((t) => t.key === sub.key);
                      const locked = !caps.petCharts;
                      return locked ? (
                        <Link key={sub.key} to="/app/pricing" className="fs-pill" style={{ textDecoration: "none" }}>
                          {sub.label} · Pro
                        </Link>
                      ) : (
                        <button
                          key={sub.key}
                          type="button"
                          className={`fs-pill ${chart.templateKey === sub.key ? "fs-pill--active" : ""}`}
                          onClick={() => tpl && applyTemplate(tpl)}
                        >
                          {sub.label} ({sub.hint})
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : null}
            </section>

            <section className="fs-card fs-card--ivory">
              <div className="fs-toolbar" style={{ marginBottom: 12 }}>
                <div>
                  <h2 className="fs-card-title" style={{ marginBottom: 4 }}>Start from a Template</h2>
                  <p className="fs-muted" style={{ margin: 0 }}>
                    Choose an editorial preset or start with a blank custom chart.
                  </p>
                </div>
                <button
                  type="button"
                  className="fs-btn fs-btn--sm"
                  onClick={() => setChart({ ...blankChart(chart.unit), style: { ...DEFAULT_STYLE } })}
                >
                  Custom Chart
                </button>
              </div>
              <div className="fs-filter-pills">
                {TEMPLATES.filter((t) => !audience || audience === "CUSTOM" || t.category === audience || (audience === "ACCESSORIES" && t.category === "RING")).map((t) => {
                  const locked = !canUseTemplate(plan, t);
                  const tierLabel = t.tier === "BASIC" ? "Basic" : "Pro";
                  return locked ? (
                    <Link key={t.key} to="/app/pricing" className="fs-pill" style={{ textDecoration: "none" }}>
                      {t.name} · {tierLabel}
                    </Link>
                  ) : (
                    <button
                      key={t.key}
                      type="button"
                      className={`fs-pill ${chart.templateKey === t.key ? "fs-pill--active" : ""}`}
                      onClick={() => applyTemplate(t)}
                    >
                      {t.name}
                    </button>
                  );
                })}
              </div>
            </section>
          </>
        ) : null}

        <div className="fs-grid-2" style={{ alignItems: "start" }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            <section className="fs-card">
              <h2 className="fs-card-title">Chart Details</h2>
              <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                <div>
                  <label className="fs-field-label" htmlFor="fs-chart-name">Chart Name</label>
                  <input
                    id="fs-chart-name"
                    className="fs-input"
                    value={chart.name}
                    maxLength={80}
                    placeholder="e.g. Tailored Outerwear Guide"
                    onChange={(e) => set({ name: e.target.value })}
                  />
                </div>
                <div className="fs-grid-2">
                  <div>
                    <label className="fs-field-label" htmlFor="fs-chart-cat">Category</label>
                    <select
                      id="fs-chart-cat"
                      className="fs-select"
                      value={chart.category}
                      onChange={(e) => set({ category: e.target.value })}
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c.charAt(0) + c.slice(1).toLowerCase()}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="fs-field-label" htmlFor="fs-chart-unit">Measurement Unit</label>
                    <select
                      id="fs-chart-unit"
                      className="fs-select"
                      value={chart.unit}
                      onChange={(e) => set({ unit: e.target.value })}
                    >
                      <option value="CM">Centimeters (CM)</option>
                      <option value="IN">Inches (IN)</option>
                    </select>
                  </div>
                </div>
                <p className="fs-muted" style={{ margin: 0 }}>
                  Enter values in the unit selected above. Shoppers can toggle CM / IN on your storefront; only &ldquo;Measurement&rdquo; columns convert automatically.
                </p>
              </div>
            </section>

            <section className="fs-card">
              <h2 className="fs-card-title">Size Table Builder</h2>
              <div style={{ overflowX: "auto" }}>
                <table style={{ borderCollapse: "separate", borderSpacing: 6, width: "100%" }}>
                  <thead>
                    <tr>
                      {chart.columns.map((c, idx) => (
                        <th key={c.id} style={{ verticalAlign: "top", minWidth: 120 }}>
                          <input
                            aria-label="Column label"
                            className="fs-input"
                            style={{ fontWeight: 600, padding: "7px 8px" }}
                            value={c.label}
                            maxLength={30}
                            onChange={(e) => updateColumn(c.id, { label: e.target.value })}
                          />
                          <select
                            aria-label="Column type"
                            className="fs-select"
                            style={{ marginTop: 4, padding: "6px 8px", fontSize: 12 }}
                            value={c.type}
                            onChange={(e) => updateColumn(c.id, { type: e.target.value })}
                          >
                            <option value="size">Size label</option>
                            <option value="measure">Measurement</option>
                          </select>
                          <div style={{ display: "flex", gap: 6, marginTop: 4, alignItems: "center" }}>
                            <button
                              type="button"
                              className="fs-btn fs-btn--sm"
                              style={{ padding: "3px 7px" }}
                              disabled={idx === 0}
                              onClick={() => moveColumn(idx, -1)}
                              title="Move left"
                            >
                              ←
                            </button>
                            <button
                              type="button"
                              className="fs-btn fs-btn--sm"
                              style={{ padding: "3px 7px" }}
                              disabled={idx === chart.columns.length - 1}
                              onClick={() => moveColumn(idx, 1)}
                              title="Move right"
                            >
                              →
                            </button>
                            <button
                              type="button"
                              style={{ color: "#9f252d", background: "none", border: 0, cursor: "pointer", fontSize: 12 }}
                              disabled={chart.columns.length <= 1}
                              onClick={() => removeColumn(c.id)}
                            >
                              Delete
                            </button>
                          </div>
                        </th>
                      ))}
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {chart.rows.map((r) => (
                      <tr key={r.id}>
                        {chart.columns.map((c) => (
                          <td key={c.id}>
                            <input
                              aria-label={`${c.label} value`}
                              className="fs-input"
                              style={{ padding: "7px 8px" }}
                              value={r.cells[c.id] || ""}
                              maxLength={30}
                              onChange={(e) => setCell(r.id, c.id, e.target.value)}
                            />
                          </td>
                        ))}
                        <td>
                          <button
                            type="button"
                            style={{ color: "#9f252d", background: "none", border: 0, cursor: "pointer", fontSize: 12 }}
                            disabled={chart.rows.length <= 1}
                            onClick={() => removeRow(r.id)}
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div style={{ display: "flex", gap: 10, marginTop: 14 }}>
                <button type="button" className="fs-btn fs-btn--sm" disabled={chart.rows.length >= 40} onClick={addRow}>
                  + Add Row
                </button>
                <button type="button" className="fs-btn fs-btn--sm" disabled={chart.columns.length >= 12} onClick={addColumn}>
                  + Add Column
                </button>
              </div>
            </section>

            <section className="fs-card">
              <h2 className="fs-card-title">How to Measure</h2>
              <label className="fs-field-label" htmlFor="fs-measure-notes">
                Instructions (one step per line)
              </label>
              <textarea
                id="fs-measure-notes"
                className="fs-textarea"
                rows={5}
                maxLength={2000}
                value={chart.howToMeasure || ""}
                onChange={(e) => set({ howToMeasure: e.target.value })}
              />
            </section>

            <section className="fs-card">
              <h2 className="fs-card-title">Smart Size Recommendation</h2>
              {!caps.recommendations ? (
                <div className="fs-banner" style={{ marginBottom: 12 }}>
                  <span>Smart size recommendations are available on the Pro plan.</span>
                  <Link to="/app/pricing" className="fs-btn fs-btn--sm">View Plans</Link>
                </div>
              ) : null}
              <label style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 14, cursor: caps.recommendations ? "pointer" : "not-allowed" }}>
                <input
                  type="checkbox"
                  checked={Boolean(caps.recommendations && chart.recommendEnabled)}
                  disabled={!caps.recommendations}
                  onChange={(e) => set({ recommendEnabled: e.target.checked })}
                />
                <span>Let shoppers enter a measurement to find their recommended size</span>
              </label>
            </section>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            <section className="fs-card">
              <h2 className="fs-card-title">Design Studio</h2>
              {!caps.customization ? (
                <div className="fs-banner" style={{ marginBottom: 16 }}>
                  <span>Colors, fonts, and table styles are available on Basic and Pro.</span>
                  <Link to="/app/pricing" className="fs-btn fs-btn--sm">View Plans</Link>
                </div>
              ) : null}
              <div className="fs-grid-3" style={{ marginBottom: 14 }}>
                <div>
                  <label className="fs-field-label">Header Color</label>
                  <input
                    type="color"
                    className="fs-input"
                    style={{ height: 42, padding: 4 }}
                    value={chart.style.headerBg}
                    disabled={!caps.customization}
                    onChange={(e) => setStyle({ headerBg: e.target.value })}
                  />
                </div>
                <div>
                  <label className="fs-field-label">Header Text</label>
                  <input
                    type="color"
                    className="fs-input"
                    style={{ height: 42, padding: 4 }}
                    value={chart.style.headerText}
                    disabled={!caps.customization}
                    onChange={(e) => setStyle({ headerText: e.target.value })}
                  />
                </div>
                <div>
                  <label className="fs-field-label">Accent Color</label>
                  <input
                    type="color"
                    className="fs-input"
                    style={{ height: 42, padding: 4 }}
                    value={chart.style.accent}
                    disabled={!caps.customization}
                    onChange={(e) => setStyle({ accent: e.target.value })}
                  />
                </div>
              </div>
              <div className="fs-grid-2">
                <div>
                  <label className="fs-field-label">Font</label>
                  <select
                    className="fs-select"
                    value={chart.style.font}
                    disabled={!caps.customization}
                    onChange={(e) => setStyle({ font: e.target.value })}
                  >
                    {Object.entries(FONT_LABELS).map(([k, v]) => (
                      <option key={k} value={k}>{v}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="fs-field-label">Table Style</label>
                  <select
                    className="fs-select"
                    value={chart.style.tableStyle}
                    disabled={!caps.customization}
                    onChange={(e) => setStyle({ tableStyle: e.target.value })}
                  >
                    {TABLE_STYLES.map((t) => (
                      <option key={t} value={t}>{t.charAt(0) + t.slice(1)}</option>
                    ))}
                  </select>
                </div>
              </div>
            </section>

            <section className="fs-card">
              <h2 className="fs-card-title">Live Storefront Preview</h2>
              <ChartPreview chart={caps.customization ? chart : { ...chart, style: DEFAULT_STYLE }} />
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
