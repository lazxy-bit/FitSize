import { convertValue } from "../utils/units";
import { DEFAULT_STYLE, FONT_STACKS } from "../utils/style";

export default function ChartTable({ columns, rows, style, unit, viewUnit }) {
  const st = { ...DEFAULT_STYLE, ...(style || {}) };
  const border = "1px solid #e1e3e5";
  const cell = (isHead, i, type) => ({
    padding: "8px 12px", textAlign: "left", whiteSpace: "nowrap",
    background: isHead ? st.headerBg : st.tableStyle === "striped" && i % 2 === 1 ? "#f6f6f7" : "#fff",
    color: isHead ? st.headerText : "#202223",
    borderBottom: border,
    ...(st.tableStyle === "bordered" ? { border } : {}),
    fontWeight: isHead || type === "size" ? 600 : 400,
  });
  return (
    <div style={{ overflowX: "auto" }}>
      <table style={{ borderCollapse: "collapse", width: "100%", fontFamily: FONT_STACKS[st.font], fontSize: 14 }}>
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c.id} style={cell(true, 0, c.type)}>
                {c.label}{c.type === "measure" ? ` (${viewUnit === "IN" ? "in" : "cm"})` : ""}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.id}>
              {columns.map((c) => (
                <td key={c.id} style={cell(false, i, c.type)}>
                  {c.type === "measure" ? convertValue(r.cells[c.id] || "", unit, viewUnit) : r.cells[c.id]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
