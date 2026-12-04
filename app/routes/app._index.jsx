import { Link, useLoaderData } from "react-router";
import db from "../db.server";
import { getContext } from "../utils/context.server";
import { PLANS } from "../utils/plans";
import "../styles/atelier-overview.css";

function formatDate(iso) {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatCategory(cat) {
  if (!cat) return "General";
  return cat.charAt(0).toUpperCase() + cat.slice(1).toLowerCase();
}

export const loader = async ({ request }) => {
  const { shop, plan } = await getContext(request);
  const since14 = new Date(Date.now() - 14 * 864e5);

  const [charts, assignments, totalViews, recentViews, chartViewGroups, productViewGroups] =
    await Promise.all([
      db.sizeChart.findMany({
        where: { shop },
        orderBy: { updatedAt: "desc" },
        include: { _count: { select: { assignments: true } } },
      }),
      db.chartAssignment.findMany({
        where: { shop },
        orderBy: { createdAt: "desc" },
        include: { chart: { select: { id: true, name: true } } },
      }),
      db.analyticsEvent.count({ where: { shop, type: "VIEW" } }),
      db.analyticsEvent.findMany({
        where: { shop, type: "VIEW", createdAt: { gte: since14 } },
        select: { createdAt: true },
      }),
      db.analyticsEvent.groupBy({
        by: ["chartId"],
        where: { shop, type: "VIEW", chartId: { not: null } },
        _count: { _all: true },
      }),
      db.analyticsEvent.groupBy({
        by: ["productId"],
        where: { shop, type: "VIEW", productId: { not: null } },
        _count: { _all: true },
      }),
    ]);

  const total = charts.length;
  const active = charts.filter((c) => c.status === "ACTIVE").length;
  const assigned = assignments.length;
  const unassigned = charts.filter((c) => c._count.assignments === 0).length;

  const viewsByChartId = Object.fromEntries(
    chartViewGroups.map((g) => [g.chartId, g._count._all]),
  );

  const mostViewedCharts = charts
    .map((c) => ({
      id: c.id,
      name: c.name,
      category: formatCategory(c.category),
      status: c.status,
      assignments: c._count.assignments,
      views: viewsByChartId[c.id] || 0,
    }))
    .sort((a, b) => b.views - a.views)
    .slice(0, 5);

  const topChart = mostViewedCharts[0];
  const mostViewed =
    topChart && topChart.views > 0
      ? { id: topChart.id, name: topChart.name, views: topChart.views }
      : null;

  const productTitleById = Object.fromEntries(
    assignments.map((a) => [a.productId, a.productTitle]),
  );

  const productPerformance = productViewGroups
    .map((g) => ({
      productId: g.productId,
      title: productTitleById[g.productId] || g.productId.split("/").pop(),
      views: g._count._all,
    }))
    .sort((a, b) => b.views - a.views)
    .slice(0, 5);

  const daily = Array.from({ length: 14 }, (_, i) => {
    const d = new Date(Date.now() - (13 - i) * 864e5);
    return { date: d.toISOString().slice(0, 10), views: 0 };
  });
  const dailyMap = Object.fromEntries(daily.map((d) => [d.date, d]));
  for (const ev of recentViews) {
    const key = ev.createdAt.toISOString().slice(0, 10);
    if (dailyMap[key]) dailyMap[key].views++;
  }

  const recentCharts = charts.slice(0, 6).map((c) => ({
    id: c.id,
    name: c.name,
    category: formatCategory(c.category),
    status: c.status,
    assignments: c._count.assignments,
    updatedAt: c.updatedAt.toISOString(),
    isNew: Math.abs(c.updatedAt.getTime() - c.createdAt.getTime()) < 2000,
  }));

  const recentActivity = [
    ...recentCharts.slice(0, 4).map((c) => ({
      id: `chart-${c.id}`,
      text: `${c.isNew ? "Created" : "Updated"} chart “${c.name}”`,
      href: `/app/charts/${c.id}`,
      date: c.updatedAt,
    })),
    ...assignments.slice(0, 4).map((a) => ({
      id: `assign-${a.id}`,
      text: `Assigned “${a.productTitle}” to ${a.chart.name}`,
      href: `/app/charts/${a.chart.id}`,
      date: a.createdAt.toISOString(),
    })),
  ]
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, 6);

  const editor = `https://${shop}/admin/themes/current/editor?context=apps&activateAppId=${process.env.SHOPIFY_API_KEY}/size_guide_embed`;

  return {
    shop,
    plan,
    total,
    active,
    assigned,
    totalViews,
    unassigned,
    mostViewed,
    daily,
    mostViewedCharts,
    productPerformance,
    recentCharts,
    recentActivity,
    editor,
  };
};

export default function Overview() {
  const {
    shop,
    plan,
    total,
    active,
    assigned,
    totalViews,
    unassigned,
    mostViewed,
    daily,
    mostViewedCharts,
    productPerformance,
    recentCharts,
    recentActivity,
    editor,
  } = useLoaderData();

  const maxDaily = Math.max(1, ...daily.map((d) => d.views));

  const setupSteps = [
    {
      done: total > 0,
      label: "Create first chart",
      detail: "Start from an editorial template or build a custom table.",
      href: "/app/charts/new",
      cta: "Create chart",
    },
    {
      done: active > 0,
      label: "Activate chart",
      detail: "Publish your chart so it is ready for storefront shoppers.",
      href: "/app/charts",
      cta: "My Size Charts",
    },
    {
      done: assigned > 0,
      label: "Assign products",
      detail: "Link your active size chart to Shopify products.",
      href: "/app/assignments",
      cta: "Manage products",
    },
    {
      done: null,
      label: "Enable storefront integration",
      detail: "Turn on the FitSize app embed or add the Size Guide block in your theme.",
      href: editor,
      cta: "Open Theme Editor",
      external: true,
    },
  ];

  const completedCount = setupSteps.filter((s) => s.done === true).length;
  const progressPct = Math.round((completedCount / 3) * 100);

  return (
    <div className="fs-ov-wrap">
      <div className="fs-ov-container">
        {/* 1. Editorial Hero */}
        <section className="fs-ov-hero" aria-label="FitSize Editorial Overview">
          <div className="fs-ov-hero-left">
            <div className="fs-ov-kicker-row">
              <span className="fs-ov-brand-label">FitSize · Atelier</span>
              <Link to="/app/pricing" className="fs-ov-plan-pill">
                {PLANS[plan].label} Plan · {plan === "PRO" ? "Manage" : "Upgrade"}
              </Link>
            </div>

            <h1 className="fs-ov-hero-title">
              A Better Fit <em>Begins Here.</em>
            </h1>

            <p className="fs-ov-hero-desc">
              Create beautiful sizing experiences that help every customer find their perfect fit.
            </p>

            <div className="fs-ov-hero-actions">
              <Link to="/app/charts/new" className="fs-ov-btn-primary">
                Create Size Chart
              </Link>
              <Link to="/app/templates" className="fs-ov-btn-ghost">
                Browse Templates
              </Link>
            </div>

            <span className="fs-ov-store-meta">Connected store: {shop}</span>
          </div>

          <div className="fs-ov-hero-right">
            <div className="fs-ov-hero-backdrop" aria-hidden="true" />
            <div className="fs-ov-hero-frame">
              <img
                src="/images/atelier-hero.jpg"
                alt="Editorial fashion lookbook in a warm ivory and burgundy atelier"
              />
              <span className="fs-ov-hero-caption">Bespoke Sizing · Storefront</span>
            </div>
          </div>
        </section>

        {/* 2. Horizontal Editorial Statistics Strip */}
        <section className="fs-ov-stats-strip" aria-label="Key Metrics">
          <div className="fs-ov-stat-cell">
            <span className="fs-ov-stat-label">Total Size Charts</span>
            <span className="fs-ov-stat-number">{total}</span>
          </div>
          <div className="fs-ov-stat-cell">
            <span className="fs-ov-stat-label">Active Charts</span>
            <span className="fs-ov-stat-number">{active}</span>
          </div>
          <div className="fs-ov-stat-cell">
            <span className="fs-ov-stat-label">Assigned Products</span>
            <span className="fs-ov-stat-number">{assigned}</span>
          </div>
          <div className="fs-ov-stat-cell">
            <span className="fs-ov-stat-label">Size Chart Views</span>
            <span className="fs-ov-stat-number">{totalViews}</span>
          </div>
        </section>

        {/* 3. Separate Insights Strip */}
        <section className="fs-ov-insights" aria-label="Editorial Insights">
          <div className="fs-ov-insight-card">
            <div>
              <div className="fs-ov-insight-eyebrow">Most Viewed Chart</div>
              <div className="fs-ov-insight-value">
                {mostViewed ? mostViewed.name : "No views recorded yet"}
              </div>
              <div className="fs-ov-insight-sub">
                {mostViewed
                  ? `${mostViewed.views} storefront guide views`
                  : "Views appear here as shoppers open your size guide."}
              </div>
            </div>
            {mostViewed ? (
              <Link to={`/app/charts/${mostViewed.id}`} className="fs-ov-btn-ghost">
                Inspect
              </Link>
            ) : null}
          </div>

          <div className="fs-ov-insight-card">
            <div>
              <div className="fs-ov-insight-eyebrow">Unassigned Charts</div>
              <div className="fs-ov-insight-value">
                {unassigned} {unassigned === 1 ? "chart" : "charts"} awaiting products
              </div>
              <div className="fs-ov-insight-sub">
                {unassigned > 0
                  ? "Link unassigned charts to products so shoppers can open them."
                  : "Every chart is currently linked to at least one product."}
              </div>
            </div>
            <Link to="/app/assignments" className="fs-ov-btn-ghost">
              Manage
            </Link>
          </div>
        </section>

        {/* 4. Quick Actions */}
        <section aria-label="Quick Actions">
          <div className="fs-ov-section-head">
            <h2 className="fs-ov-section-title">Quick Actions</h2>
          </div>
          <div className="fs-ov-actions-grid">
            <Link to="/app/charts/new" className="fs-ov-action-tile">
              <span className="fs-ov-action-icon" aria-hidden="true">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path d="M12 5v14M5 12h14" />
                </svg>
              </span>
              <span className="fs-ov-action-title">Create Size Chart</span>
              <span className="fs-ov-action-desc">Craft a tailored measurement table from scratch or template.</span>
            </Link>

            <Link to="/app/templates" className="fs-ov-action-tile">
              <span className="fs-ov-action-icon" aria-hidden="true">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <rect x="3" y="4" width="18" height="16" rx="2" />
                  <path d="M3 10h18M9 4v16" />
                </svg>
              </span>
              <span className="fs-ov-action-title">Browse Templates</span>
              <span className="fs-ov-action-desc">Start with curated apparel, footwear, and kids presets.</span>
            </Link>

            <Link to="/app/assignments" className="fs-ov-action-tile">
              <span className="fs-ov-action-icon" aria-hidden="true">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                </svg>
              </span>
              <span className="fs-ov-action-title">Manage Products</span>
              <span className="fs-ov-action-desc">Assign or unassign charts across your Shopify catalog.</span>
            </Link>

            <Link to="/app/analytics" className="fs-ov-action-tile">
              <span className="fs-ov-action-icon" aria-hidden="true">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
                </svg>
              </span>
              <span className="fs-ov-action-title">View Analytics</span>
              <span className="fs-ov-action-desc">Track guide views, chart performance, and trends.</span>
            </Link>
          </div>
        </section>

        {/* 5. Performance & Recent Activity */}
        <section aria-label="Performance and Activity">
          <div className="fs-ov-section-head">
            <h2 className="fs-ov-section-title">Performance &amp; Activity</h2>
            <Link to="/app/analytics" className="fs-ov-section-link">
              Full Analytics →
            </Link>
          </div>

          <div className="fs-ov-perf-grid">
            <div className="fs-ov-panel">
              <h3 className="fs-ov-mini-heading">Size chart views over time (last 14 days)</h3>
              <div className="fs-ov-bars">
                {daily.map((d) => (
                  <div key={d.date} className="fs-ov-bar-col" title={`${d.date}: ${d.views} views`}>
                    <div
                      className={`fs-ov-bar${d.views === 0 ? " fs-ov-bar--empty" : ""}`}
                      style={{ height: `${Math.max(4, Math.round((d.views / maxDaily) * 100))}%` }}
                    />
                  </div>
                ))}
              </div>

              <div className="fs-ov-subgrid">
                <div>
                  <h4 className="fs-ov-mini-heading">Most Viewed Charts</h4>
                  {mostViewedCharts.length === 0 ? (
                    <p className="fs-ov-muted">No charts created yet.</p>
                  ) : (
                    <div className="fs-ov-list">
                      {mostViewedCharts.map((c) => (
                        <div key={c.id} className="fs-ov-list-row">
                          <Link to={`/app/charts/${c.id}`} className="fs-ov-list-link">
                            {c.name}
                          </Link>
                          <span className="fs-ov-muted">{c.views} views</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <h4 className="fs-ov-mini-heading">Product Performance</h4>
                  {productPerformance.length === 0 ? (
                    <p className="fs-ov-muted">No product-level views recorded yet.</p>
                  ) : (
                    <div className="fs-ov-list">
                      {productPerformance.map((p) => (
                        <div key={p.productId} className="fs-ov-list-row">
                          <span>{p.title}</span>
                          <span className="fs-ov-muted">{p.views} views</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="fs-ov-panel">
              <h3 className="fs-ov-mini-heading">Recent Activity</h3>
              {recentActivity.length === 0 ? (
                <p className="fs-ov-muted">Activity will appear here as you create charts and assign products.</p>
              ) : (
                <div className="fs-ov-list">
                  {recentActivity.map((item) => (
                    <div key={item.id} className="fs-ov-list-row">
                      <Link to={item.href} className="fs-ov-list-link">
                        {item.text}
                      </Link>
                      <span className="fs-ov-muted">{formatDate(item.date)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* 6. Recent Size Charts */}
        <section aria-label="Recent Size Charts">
          <div className="fs-ov-section-head">
            <h2 className="fs-ov-section-title">Recent Size Charts</h2>
            <Link to="/app/charts" className="fs-ov-section-link">
              All Charts →
            </Link>
          </div>

          <div className="fs-ov-table-wrap">
            {recentCharts.length === 0 ? (
              <div style={{ padding: "28px 24px" }}>
                <p className="fs-ov-muted" style={{ margin: 0 }}>
                  No size charts yet.{" "}
                  <Link to="/app/charts/new" className="fs-ov-section-link">
                    Create your first chart
                  </Link>
                </p>
              </div>
            ) : (
              <table className="fs-ov-table">
                <thead>
                  <tr>
                    <th>Chart Name</th>
                    <th>Category</th>
                    <th>Status</th>
                    <th>Assigned Products</th>
                    <th>Last Updated</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {recentCharts.map((c) => (
                    <tr key={c.id}>
                      <td>
                        <Link to={`/app/charts/${c.id}`} className="fs-ov-list-link">
                          {c.name}
                        </Link>
                      </td>
                      <td>{c.category}</td>
                      <td>
                        <span
                          className={`fs-ov-badge ${
                            c.status === "ACTIVE" ? "fs-ov-badge--active" : "fs-ov-badge--draft"
                          }`}
                        >
                          {c.status === "ACTIVE" ? "Active" : "Draft"}
                        </span>
                      </td>
                      <td>{c.assignments}</td>
                      <td>{formatDate(c.updatedAt)}</td>
                      <td>
                        <Link to={`/app/charts/${c.id}`} className="fs-ov-btn-ghost">
                          Manage
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </section>

        {/* 7. Setup Progress */}
        <section className="fs-ov-setup" aria-label="Setup Progress">
          <div className="fs-ov-section-head">
            <h2 className="fs-ov-section-title">Atelier Setup Progress</h2>
            <span className="fs-ov-muted">{completedCount} of 3 app steps completed</span>
          </div>

          <div className="fs-ov-progress-track">
            <div className="fs-ov-progress-fill" style={{ width: `${progressPct}%` }} />
          </div>

          {setupSteps.map((s) => (
            <div key={s.label} className="fs-ov-step-row">
              <div className="fs-ov-step-left">
                <span
                  className={`fs-ov-step-dot ${
                    s.done ? "fs-ov-step-dot--done" : "fs-ov-step-dot--todo"
                  }`}
                >
                  {s.done ? "✓" : "·"}
                </span>
                <div>
                  <div style={{ fontWeight: 600 }}>{s.label}</div>
                  <div className="fs-ov-muted">{s.detail}</div>
                </div>
              </div>
              {s.external ? (
                <a href={s.href} target="_blank" rel="noreferrer" className="fs-ov-btn-ghost">
                  {s.cta}
                </a>
              ) : (
                <Link to={s.href} className="fs-ov-btn-ghost">
                  {s.cta}
                </Link>
              )}
            </div>
          ))}
        </section>
      </div>
    </div>
  );
}
