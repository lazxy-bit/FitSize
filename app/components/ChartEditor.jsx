import { useState } from "react";
import ChartPreview from "./ChartPreview";
import { PLANS } from "../utils/plans";
import { CATEGORIES } from "../utils/templates";
import { DEFAULT_STYLE, FONT_LABELS, TABLE_STYLES } from "../utils/style";

const uid = (p) => p + Math.random().toString(36).slice(2, 8).replace(/[^a-z0-9]/g, "0");
const input = { width: "100%", minWidth: 84, padding: "6px 8px", border: "1px solid #c9cccf", borderRadius: 6, font: "inherit", boxSizing: "border-box" };

export default function ChartEditor({ initial, plan, errors, saving, onSave }) {
  const caps = PLANS[plan];
  const [chart, setChart] = useState({ ...initial, style: { ...DEFAULT_STYLE, ...(initial.style || {}) } });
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
  const removeColumn = (id) => setChart((c) => c.columns.length <= 1 ? c : ({
    ...c,
    columns: c.columns.filter((x) => x.id !== id),
    rows: c.rows.map((r) => { const cells = { ...r.cells }; delete cells[id]; return { ...r, cells }; }),
  }));
  const updateColumn = (id, patch) => set({ columns: chart.columns.map((c) => (c.id === id ? { ...c, ...patch } : c)) });
  const addRow = () => set({ rows: [...chart.rows, { id: uid("r"), cells: Object.fromEntries(chart.columns.map((c) => [c.id, ""])) }] });
  const removeRow = (id) => chart.rows.length > 1 && set({ rows: chart.rows.filter((r) => r.id !== id) });
  const setCell = (rid, cid, v) => set({ rows: chart.rows.map((r) => (r.id === rid ? { ...r, cells: { ...r.cells, [cid]: v } } : r)) });

  const save = (status) => onSave({ ...chart, status });

  return (
    <>
      <s-button slot="primary-action" variant="primary" loading={saving ? "true" : undefined} onClick={() => save("ACTIVE")}>Save &amp; activate</s-button>
      <s-button slot="secondary-actions" loading={saving ? "true" : undefined} onClick={() => save("DRAFT")}>Save as draft</s-button>

      {errors?.length ? (
        <s-banner tone="critical" heading="Please fix the following">
          <s-stack gap="small-200">{errors.map((e, i) => <s-text key={i}>{e}</s-text>)}</s-stack>
        </s-banner>
      ) : null}

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(360px, 1fr))", gap: 16, alignItems: "start" }}>
        <s-stack gap="base">
          <s-section heading="Chart details">
            <s-stack gap="base">
              <s-text-field label="Chart name" value={chart.name} maxLength={80} onInput={(e) => set({ name: e.currentTarget.value })} />
              <s-stack direction="inline" gap="base">
                <s-select label="Category" value={chart.category} onChange={(e) => set({ category: e.currentTarget.value })}>
                  {CATEGORIES.map((c) => <s-option key={c} value={c}>{c.charAt(0) + c.slice(1).toLowerCase()}</s-option>)}
                </s-select>
                <s-select label="Measurement unit" value={chart.unit} onChange={(e) => set({ unit: e.currentTarget.value })}>
                  <s-option value="CM">Centimeters (CM)</s-option>
                  <s-option value="IN">Inches (IN)</s-option>
                </s-select>
              </s-stack>
              <s-text color="subdued">Enter values in the unit selected above. Customers can switch between CM and IN on your store; only “Measurement” columns are converted.</s-text>
            </s-stack>
          </s-section>

          <s-section heading="Size table">
            <s-stack gap="base">
              <div style={{ overflowX: "auto" }}>
                <table style={{ borderCollapse: "separate", borderSpacing: 6 }}>
                  <thead>
                    <tr>
                      {chart.columns.map((c) => (
                        <th key={c.id} style={{ verticalAlign: "top", minWidth: 110 }}>
                          <input aria-label="Column label" style={{ ...input, fontWeight: 600 }} value={c.label} maxLength={30} onChange={(e) => updateColumn(c.id, { label: e.target.value })} />
                          <select aria-label="Column type" style={{ ...input, marginTop: 4 }} value={c.type} onChange={(e) => updateColumn(c.id, { type: e.target.value })}>
                            <option value="size">Size label</option>
                            <option value="measure">Measurement</option>
                          </select>
                          <button type="button" style={{ marginTop: 4, color: "#8e1f0b", background: "none", border: 0, cursor: "pointer" }} disabled={chart.columns.length <= 1} onClick={() => removeColumn(c.id)}>Delete column</button>
                        </th>
                      ))}
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {chart.rows.map((r) => (
                      <tr key={r.id}>
                        {chart.columns.map((c) => (
                          <td key={c.id}><input aria-label={`${c.label} value`} style={input} value={r.cells[c.id] || ""} maxLength={30} onChange={(e) => setCell(r.id, c.id, e.target.value)} /></td>
                        ))}
                        <td><button type="button" style={{ color: "#8e1f0b", background: "none", border: 0, cursor: "pointer" }} disabled={chart.rows.length <= 1} onClick={() => removeRow(r.id)}>Delete</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <s-stack direction="inline" gap="small-200">
                <s-button onClick={addRow} disabled={chart.rows.length >= 40 ? "true" : undefined}>Add row</s-button>
                <s-button onClick={addColumn} disabled={chart.columns.length >= 12 ? "true" : undefined}>Add column</s-button>
              </s-stack>
              <s-text color="subdued">Tip: use ranges like 86-91 for measurements. International conversions (US / UK / EU) are just extra “Size label” columns.</s-text>
            </s-stack>
          </s-section>

          <s-section heading="How to measure">
            <s-text-area label="Instructions shown in the size guide popup (one step per line)" rows={6} maxLength={2000} value={chart.howToMeasure} onInput={(e) => set({ howToMeasure: e.currentTarget.value })} />
          </s-section>

          <s-section heading="Smart size recommendation">
            {!caps.recommendations ? <s-banner tone="info">Smart size recommendations are available on the Pro plan. <s-link href="/app/pricing">View plans</s-link></s-banner> : null}
            <s-checkbox label="Let customers enter a measurement to find their size" checked={caps.recommendations && chart.recommendEnabled} disabled={!caps.recommendations ? "true" : undefined} onChange={(e) => set({ recommendEnabled: e.currentTarget.checked })} />
          </s-section>
        </s-stack>

        <s-stack gap="base">
          <s-section heading="Appearance">
            {!caps.customization ? <s-banner tone="info">Colors, fonts and table styles are available on Basic and Pro. <s-link href="/app/pricing">View plans</s-link></s-banner> : null}
            <s-stack gap="base">
              <s-stack direction="inline" gap="base">
                <s-color-field label="Header color" value={chart.style.headerBg} disabled={!caps.customization ? "true" : undefined} onChange={(e) => setStyle({ headerBg: e.currentTarget.value })} />
                <s-color-field label="Header text" value={chart.style.headerText} disabled={!caps.customization ? "true" : undefined} onChange={(e) => setStyle({ headerText: e.currentTarget.value })} />
                <s-color-field label="Accent" value={chart.style.accent} disabled={!caps.customization ? "true" : undefined} onChange={(e) => setStyle({ accent: e.currentTarget.value })} />
              </s-stack>
              <s-stack direction="inline" gap="base">
                <s-select label="Font" value={chart.style.font} disabled={!caps.customization ? "true" : undefined} onChange={(e) => setStyle({ font: e.currentTarget.value })}>
                  {Object.entries(FONT_LABELS).map(([k, v]) => <s-option key={k} value={k}>{v}</s-option>)}
                </s-select>
                <s-select label="Table style" value={chart.style.tableStyle} disabled={!caps.customization ? "true" : undefined} onChange={(e) => setStyle({ tableStyle: e.currentTarget.value })}>
                  {TABLE_STYLES.map((t) => <s-option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</s-option>)}
                </s-select>
              </s-stack>
            </s-stack>
          </s-section>

          <s-section heading="Live preview">
            <ChartPreview chart={caps.customization ? chart : { ...chart, style: DEFAULT_STYLE }} />
          </s-section>
        </s-stack>
      </div>
    </>
  );
}
