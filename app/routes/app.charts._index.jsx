import { useEffect, useMemo, useState } from "react";
import { Link, useFetcher, useLoaderData } from "react-router";
import { getContext } from "../utils/context.server";
import { duplicateChart, listCharts, removeChart, setChartStatus } from "../models/chart.server";

function formatDate(iso) {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export const loader = async ({ request }) => {
  const { shop, plan } = await getContext(request);
  const charts = await listCharts(shop);
  return {
    plan,
    charts: charts.map((c) => ({
      ...c,
      updatedAt: c.updatedAt.toISOString(),
    })),
  };
};

export const action = async ({ request }) => {
  const { admin, shop, plan } = await getContext(request);
  const form = await request.formData();
  const id = String(form.get("id") || "");
  switch (form.get("intent")) {
    case "duplicate":
      return duplicateChart(shop, id, plan);
    case "delete":
      return removeChart({ admin, shop, id });
    case "activate":
      return setChartStatus({ admin, shop, plan, id, status: "ACTIVE" });
    case "deactivate":
      return setChartStatus({ admin, shop, plan, id, status: "DRAFT" });
    default:
      return { ok: false, error: "Unknown action." };
  }
};

function ChartRow({ chart }) {
  const f = useFetcher();
  const busy = f.state !== "idle";
  const run = (intent) => f.submit({ intent, id: chart.id }, { method: "post" });

  useEffect(() => {
    if (f.data?.error) shopify.toast.show(f.data.error, { isError: true });
  }, [f.data]);

  return (
    <tr>
      <td>
        <Link to={`/app/charts/${chart.id}`} className="fs-link" style={{ fontWeight: 600 }}>
          {chart.name}
        </Link>
      </td>
      <td>{chart.category.charAt(0) + chart.category.slice(1).toLowerCase()}</td>
      <td>
        <span className={`fs-badge ${chart.status === "ACTIVE" ? "fs-badge--active" : ""}`}>
          {chart.status === "ACTIVE" ? "Active" : "Draft"}
        </span>
      </td>
      <td>{chart._count.assignments}</td>
      <td className="fs-muted">{formatDate(chart.updatedAt)}</td>
      <td>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Link to={`/app/charts/${chart.id}`} className="fs-btn fs-btn--sm">
            Edit
          </Link>
          <Link to={`/app/assignments?chartId=${chart.id}`} className="fs-btn fs-btn--sm">
            Manage Products
          </Link>
          <button
            type="button"
            className="fs-btn fs-btn--sm"
            disabled={busy}
            onClick={() => run(chart.status === "ACTIVE" ? "deactivate" : "activate")}
          >
            {chart.status === "ACTIVE" ? "Deactivate" : "Activate"}
          </button>
          <button
            type="button"
            className="fs-btn fs-btn--sm"
            disabled={busy}
            onClick={() => run("duplicate")}
          >
            Duplicate
          </button>
          <button
            type="button"
            className="fs-btn fs-btn--sm fs-btn--danger"
            disabled={busy}
            onClick={() =>
              window.confirm(`Delete "${chart.name}"? This also removes it from its products.`) &&
              run("delete")
            }
          >
            Delete
          </button>
        </div>
      </td>
    </tr>
  );
}

export default function Charts() {
  const { charts } = useLoaderData();
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return charts.filter((c) => {
      if (statusFilter !== "ALL" && c.status !== statusFilter) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q)
      );
    });
  }, [charts, query, statusFilter]);

  return (
    <div className="fs-page-wrap">
      <div className="fs-page-container">
        <header className="fs-page-header">
          <div>
            <p className="fs-eyebrow">FitSize · Atelier</p>
            <h1 className="fs-page-title">My Size Charts</h1>
            <p className="fs-page-subtitle">
              Manage your size guides, activation status, and linked Shopify products.
            </p>
          </div>
          <div className="fs-header-actions">
            <Link to="/app/assignments" className="fs-btn">
              Assign Products
            </Link>
            <Link to="/app/charts/new" className="fs-btn fs-btn--primary">
              Create Size Chart
            </Link>
          </div>
        </header>

        {charts.length === 0 ? (
          <section className="fs-card fs-card--ivory" style={{ textAlign: "center", padding: "48px 24px" }}>
            <h2 className="fs-card-title">No size charts yet</h2>
            <p className="fs-muted" style={{ marginBottom: 20 }}>
              Start from a curated fashion template or craft your own measurement table.
            </p>
            <div style={{ display: "inline-flex", gap: 12, flexWrap: "wrap" }}>
              <Link to="/app/templates" className="fs-btn fs-btn--primary">
                Browse Templates
              </Link>
              <Link to="/app/charts/new" className="fs-btn">
                Start from Scratch
              </Link>
            </div>
          </section>
        ) : (
          <>
            <div className="fs-toolbar">
              <div style={{ minWidth: 260, flex: "1 1 260px", maxWidth: 420 }}>
                <input
                  type="search"
                  className="fs-input"
                  placeholder="Search charts by name or category..."
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  aria-label="Search size charts"
                />
              </div>
              <div className="fs-filter-pills" role="group" aria-label="Filter by status">
                {[
                  { key: "ALL", label: `All (${charts.length})` },
                  { key: "ACTIVE", label: `Active (${charts.filter((c) => c.status === "ACTIVE").length})` },
                  { key: "DRAFT", label: `Draft (${charts.filter((c) => c.status !== "ACTIVE").length})` },
                ].map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    className={`fs-pill ${statusFilter === tab.key ? "fs-pill--active" : ""}`}
                    onClick={() => setStatusFilter(tab.key)}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="fs-table-wrap">
              {filtered.length === 0 ? (
                <div style={{ padding: "28px 24px" }} className="fs-muted">
                  No charts match your current search or filter.
                </div>
              ) : (
                <table className="fs-table">
                  <thead>
                    <tr>
                      <th>Chart Name</th>
                      <th>Category</th>
                      <th>Status</th>
                      <th>Products</th>
                      <th>Last Updated</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((c) => (
                      <ChartRow key={c.id} chart={c} />
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
