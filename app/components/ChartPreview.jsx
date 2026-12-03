import { useEffect, useState } from "react";
import ChartTable from "./ChartTable";

export default function ChartPreview({ chart }) {
  const [device, setDevice] = useState("desktop");
  const [viewUnit, setViewUnit] = useState(chart.unit);
  useEffect(() => setViewUnit(chart.unit), [chart.unit]);

  return (
    <s-stack gap="base">
      <s-stack direction="inline" gap="small-200">
        <s-button variant={device === "desktop" ? "primary" : "secondary"} onClick={() => setDevice("desktop")}>Desktop</s-button>
        <s-button variant={device === "mobile" ? "primary" : "secondary"} onClick={() => setDevice("mobile")}>Mobile</s-button>
        <s-button variant={viewUnit === "CM" ? "primary" : "secondary"} onClick={() => setViewUnit("CM")}>CM</s-button>
        <s-button variant={viewUnit === "IN" ? "primary" : "secondary"} onClick={() => setViewUnit("IN")}>IN</s-button>
      </s-stack>
      <div style={{ background: "#f1f2f3", padding: 16, borderRadius: 12, display: "flex", justifyContent: "center" }}>
        <div style={{ background: "#fff", borderRadius: 12, padding: 16, width: device === "mobile" ? 340 : "100%", maxWidth: "100%", boxShadow: "0 8px 24px rgba(0,0,0,.12)" }}>
          <div style={{ fontWeight: 700, fontSize: 18, marginBottom: 12 }}>{chart.name || "Size guide"}</div>
          <ChartTable columns={chart.columns} rows={chart.rows} style={chart.style} unit={chart.unit} viewUnit={viewUnit} />
          {chart.howToMeasure ? (
            <div style={{ marginTop: 16 }}>
              <div style={{ fontWeight: 600, marginBottom: 6 }}>How to measure</div>
              {chart.howToMeasure.split("\n").filter(Boolean).map((l, i) => <p key={i} style={{ margin: "0 0 6px", fontSize: 14 }}>{l}</p>)}
            </div>
          ) : null}
        </div>
      </div>
    </s-stack>
  );
}
