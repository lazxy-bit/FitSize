import { Link, useLoaderData } from "react-router";
import { getContext } from "../utils/context.server";
import { PLANS } from "../utils/plans";
import { getAnalytics } from "../models/analytics.server";

export const loader = async ({ request }) => {
  const { shop, plan } = await getContext(request);
  const url = new URL(request.url);
  const days = Number(url.searchParams.get("days") || 30);
  const advanced = PLANS[plan].advancedAnalytics;
  return { advanced, data: await getAnalytics(shop, advanced, days) };
};

export default function Analytics() {
  const { advanced, data } = useLoaderData();
  const max = advanced ? Math.max(1, ...data.daily.map((d) => d.views)) : 1;

  return (
    <div className="fs-page-wrap">
      <div className="fs-page-container">
        <header className="fs-page-header">
          <div>
            <p className="fs-eyebrow">FitSize · Insights</p>
            <h1 className="fs-page-title">Analytics</h1>
            <p className="fs-page-subtitle">
              Track storefront size guide views without collecting personal customer data.
            </p>
          </div>
          <div className="fs-filter-pills" role="group" aria-label="Date range">
            {[7, 30, 90].map((d) => (
              <Link
                key={d}
                to={`/app/analytics?days=${d}`}
                className={`fs-pill ${data.days === d ? "fs-pill--active" : ""}`}
                style={{ textDecoration: "none" }}
              >
                Last {d} days
              </Link>
            ))}
          </div>
        </header>

        <section className="fs-card">
          <div className="fs-grid-3">
            <div>
              <div className="fs-eyebrow" style={{ color: "#6d6356" }}>Last 7 Days</div>
              <div style={{ fontFamily: '"Cormorant Garamond", Georgia, serif', fontSize: 42, fontWeight: 500 }}>
                {data.views7}
              </div>
            </div>
            <div>
              <div className="fs-eyebrow" style={{ color: "#6d6356" }}>Last {data.days} Days</div>
              <div style={{ fontFamily: '"Cormorant Garamond", Georgia, serif', fontSize: 42, fontWeight: 500 }}>
                {data.viewsRange}
              </div>
            </div>
            {advanced ? (
              <div>
                <div className="fs-eyebrow" style={{ color: "#6d6356" }}>Recommendations ({data.days}d)</div>
                <div style={{ fontFamily: '"Cormorant Garamond", Georgia, serif', fontSize: 42, fontWeight: 500 }}>
                  {data.recsRange}
                </div>
              </div>
            ) : (
              <div>
                <div className="fs-eyebrow" style={{ color: "#6d6356" }}>30-Day Views</div>
                <div style={{ fontFamily: '"Cormorant Garamond", Georgia, serif', fontSize: 42, fontWeight: 500 }}>
                  {data.views30}
                </div>
              </div>
            )}
          </div>
        </section>

        {advanced ? (
          <>
            <section className="fs-card">
              <h2 className="fs-card-title">Daily Views (Last {data.days} Days)</h2>
              <div style={{ display: "flex", alignItems: "flex-end", gap: 3, height: 150, paddingTop: 12, borderBottom: "1px solid rgba(41,37,31,0.12)" }}>
                {data.daily.map((d) => (
                  <div
                    key={d.date}
                    title={`${d.date}: ${d.views} views`}
                    style={{
                      flex: 1,
                      background: d.views ? "#9f252d" : "#b49b7b",
                      borderRadius: "2px 2px 0 0",
                      minHeight: 3,
                      height: `${Math.max(4, Math.round((d.views / max) * 100))}%`,
                      opacity: d.views ? 1 : 0.22,
                    }}
                  />
                ))}
              </div>
            </section>

            <div className="fs-grid-2">
              <section className="fs-table-wrap">
                <div style={{ padding: "18px 20px 8px" }}>
                  <h2 className="fs-card-title" style={{ marginBottom: 0 }}>Views by Size Chart</h2>
                </div>
                {data.perChart.length === 0 ? (
                  <div style={{ padding: "16px 20px 24px" }} className="fs-muted">No chart activity yet.</div>
                ) : (
                  <table className="fs-table">
                    <thead>
                      <tr>
                        <th>Chart</th>
                        <th>Views</th>
                        <th>Recommendations</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.perChart.map((c) => (
                        <tr key={c.name}>
                          <td>{c.name}</td>
                          <td>{c.views}</td>
                          <td>{c.recs}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </section>

              <section className="fs-table-wrap">
                <div style={{ padding: "18px 20px 8px" }}>
                  <h2 className="fs-card-title" style={{ marginBottom: 0 }}>Views by Product</h2>
                </div>
                {data.perProduct.length === 0 ? (
                  <div style={{ padding: "16px 20px 24px" }} className="fs-muted">No product-level views yet.</div>
                ) : (
                  <table className="fs-table">
                    <thead>
                      <tr>
                        <th>Product</th>
                        <th>Views</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.perProduct.map((p) => (
                        <tr key={p.title}>
                          <td>{p.title}</td>
                          <td>{p.views}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </section>
            </div>
          </>
        ) : (
          <div className="fs-banner">
            <span>
              <strong>Advanced Analytics:</strong> Daily trends, per-chart breakdown, per-product performance, and recommendation tracking are included in the Pro plan.
            </span>
            <Link to="/app/pricing" className="fs-btn fs-btn--primary fs-btn--sm">
              Upgrade Plan
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
