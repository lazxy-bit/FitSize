import { useEffect, useState } from "react";
import ChartTable from "./ChartTable";
import { getDiagramSvg } from "../utils/measure-diagrams";

export default function ChartPreview({ chart }) {
  const [device, setDevice] = useState("desktop");
  const [viewUnit, setViewUnit] = useState(chart.unit);
  useEffect(() => setViewUnit(chart.unit), [chart.unit]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <div className="fs-toolbar">
        <div className="fs-filter-pills">
          <button
            type="button"
            className={`fs-pill ${device === "desktop" ? "fs-pill--active" : ""}`}
            onClick={() => setDevice("desktop")}
          >
            Desktop
          </button>
          <button
            type="button"
            className={`fs-pill ${device === "mobile" ? "fs-pill--active" : ""}`}
            onClick={() => setDevice("mobile")}
          >
            Mobile
          </button>
        </div>
        <div className="fs-filter-pills">
          <button
            type="button"
            className={`fs-pill ${viewUnit === "CM" ? "fs-pill--active" : ""}`}
            onClick={() => setViewUnit("CM")}
          >
            CM
          </button>
          <button
            type="button"
            className={`fs-pill ${viewUnit === "IN" ? "fs-pill--active" : ""}`}
            onClick={() => setViewUnit("IN")}
          >
            IN
          </button>
        </div>
      </div>

      <div
        style={{
          background: "#ede5d8",
          padding: 20,
          borderRadius: 6,
          display: "flex",
          justifyContent: "center",
          border: "1px solid rgba(180, 155, 123, 0.45)",
        }}
      >
        <div
          style={{
            background: "#fff",
            borderRadius: 6,
            padding: 20,
            width: device === "mobile" ? 340 : "100%",
            maxWidth: "100%",
            boxShadow: "0 12px 28px rgba(41, 37, 31, 0.1)",
          }}
        >
          <div
            style={{
              fontFamily: '"Cormorant Garamond", Georgia, serif',
              fontWeight: 600,
              fontSize: 22,
              marginBottom: 14,
              color: "#29251f",
            }}
          >
            {chart.name || "Size Guide"}
          </div>
          <ChartTable
            columns={chart.columns}
            rows={chart.rows}
            style={chart.style}
            unit={chart.unit}
            viewUnit={viewUnit}
          />
          {chart.howToMeasure ? (
            <div style={{ marginTop: 16, paddingTop: 12, borderTop: "1px solid rgba(41,37,31,0.1)" }}>
              <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 8, color: "#29251f" }}>
                How to measure
              </div>
              <div style={{ display: "flex", gap: 16, alignItems: "center", flexWrap: "wrap" }}>
                <div
                  aria-hidden="true"
                  style={{ flexShrink: 0 }}
                  dangerouslySetInnerHTML={{ __html: getDiagramSvg(chart) }}
                />
                <div style={{ flex: 1, minWidth: 180 }}>
                  {chart.howToMeasure
                    .split("\n")
                    .filter(Boolean)
                    .map((l, i) => (
                      <p key={i} style={{ margin: "0 0 6px", fontSize: 13, color: "#5c5449" }}>
                        {l}
                      </p>
                    ))}
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
