import { useEffect, useState } from "react";
import { Link, useFetcher, useLoaderData, useSearchParams } from "react-router";
import { getContext } from "../utils/context.server";
import { listCharts } from "../models/chart.server";
import { assignProducts, listAssignments, unassign } from "../models/assignment.server";

export const loader = async ({ request }) => {
  const { shop } = await getContext(request);
  const [charts, assignments] = await Promise.all([listCharts(shop), listAssignments(shop)]);
  return { charts: charts.map((c) => ({ id: c.id, name: c.name, status: c.status })), assignments };
};

export const action = async ({ request }) => {
  const { admin, shop, plan } = await getContext(request);
  const form = await request.formData();
  try {
    if (form.get("intent") === "assign") {
      let products = [];
      try {
        products = JSON.parse(form.get("products"));
      } catch {
        /* handled below */
      }
      return await assignProducts({ admin, shop, plan, chartId: String(form.get("chartId")), products });
    }
    if (form.get("intent") === "unassign") {
      return await unassign({ admin, shop, assignmentId: String(form.get("assignmentId")) });
    }
  } catch (e) {
    return { ok: false, error: e.message };
  }
  return { ok: false, error: "Unknown action." };
};

export default function Assignments() {
  const { charts, assignments } = useLoaderData();
  const [searchParams] = useSearchParams();
  const fetcher = useFetcher();
  const initialChartId = searchParams.get("chartId");
  const [chartId, setChartId] = useState(
    charts.some((c) => c.id === initialChartId) ? initialChartId : charts[0]?.id || "",
  );
  const busy = fetcher.state !== "idle";

  useEffect(() => {
    if (initialChartId && charts.some((c) => c.id === initialChartId)) {
      setChartId(initialChartId);
    }
  }, [initialChartId, charts]);

  useEffect(() => {
    if (!fetcher.data) return;
    if (fetcher.data.ok) shopify.toast.show("Assignments updated");
    else if (fetcher.data.error) shopify.toast.show(fetcher.data.error, { isError: true });
  }, [fetcher.data]);

  async function pick() {
    const selected = await shopify.resourcePicker({ type: "product", multiple: true, action: "select" });
    if (!selected?.length) return;
    fetcher.submit(
      { intent: "assign", chartId, products: JSON.stringify(selected.map((p) => ({ id: p.id, title: p.title }))) },
      { method: "post" },
    );
  }

  const selected = charts.find((c) => c.id === chartId);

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
            <h1 className="fs-page-title">Product Assignments</h1>
            <p className="fs-page-subtitle">
              Link active size charts to your Shopify catalog. Each product uses one active chart.
            </p>
          </div>
        </header>

        {!charts.length ? (
          <section className="fs-card fs-card--ivory" style={{ textAlign: "center", padding: "40px 24px" }}>
            <h2 className="fs-card-title">Create a size chart first</h2>
            <p className="fs-muted" style={{ marginBottom: 18 }}>
              Once you have a size chart, you can assign it to your Shopify products here.
            </p>
            <Link to="/app/charts/new" className="fs-btn fs-btn--primary">
              Create Size Chart
            </Link>
          </section>
        ) : (
          <>
            <section className="fs-card">
              <h2 className="fs-card-title">Assign a Chart to Products</h2>
              <div style={{ display: "flex", flexDirection: "column", gap: 14, maxWidth: 520 }}>
                <div>
                  <label className="fs-field-label" htmlFor="fs-assign-chart">Size Chart</label>
                  <select
                    id="fs-assign-chart"
                    className="fs-select"
                    value={chartId}
                    onChange={(e) => setChartId(e.target.value)}
                  >
                    {charts.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                        {c.status === "ACTIVE" ? "" : " (Draft)"}
                      </option>
                    ))}
                  </select>
                </div>

                {selected?.status !== "ACTIVE" ? (
                  <div className="fs-banner">
                    This chart is currently a draft. Products can be assigned, but the size guide only appears on your storefront once the chart is active.
                  </div>
                ) : null}

                <p className="fs-muted" style={{ margin: 0 }}>
                  Assigning a product that already has a chart replaces its previous assignment automatically.
                </p>

                <div>
                  <button type="button" className="fs-btn fs-btn--primary" disabled={busy} onClick={pick}>
                    {busy ? "Updating..." : "Select Products"}
                  </button>
                </div>
              </div>
            </section>

            <section className="fs-table-wrap">
              <div style={{ padding: "18px 20px 8px" }}>
                <h2 className="fs-card-title" style={{ marginBottom: 0 }}>Assigned Products</h2>
              </div>
              {assignments.length === 0 ? (
                <div style={{ padding: "16px 20px 24px" }} className="fs-muted">
                  No products assigned yet.
                </div>
              ) : (
                <table className="fs-table">
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>Size Chart</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {assignments.map((a) => (
                      <tr key={a.id}>
                        <td>{a.productTitle}</td>
                        <td>
                          <Link to={`/app/charts/${a.chartId}`} className="fs-link">
                            {a.chart.name}
                          </Link>
                        </td>
                        <td>
                          <span className={`fs-badge ${a.chart.status === "ACTIVE" ? "fs-badge--active" : ""}`}>
                            {a.chart.status === "ACTIVE" ? "Live" : "Draft"}
                          </span>
                        </td>
                        <td>
                          <button
                            type="button"
                            className="fs-btn fs-btn--sm fs-btn--danger"
                            disabled={busy}
                            onClick={() => fetcher.submit({ intent: "unassign", assignmentId: a.id }, { method: "post" })}
                          >
                            Remove
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </section>
          </>
        )}
      </div>
    </div>
  );
}
