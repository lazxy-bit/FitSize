import { useLoaderData } from "react-router";
import db from "../db.server";
import { getContext } from "../utils/context.server";
import { PLANS } from "../utils/plans";

function formatDate(iso) {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatStoreName(shop) {
  return shop.replace(/\.myshopify\.com$/i, "");
}

export const loader = async ({ request }) => {
  const { shop, plan } = await getContext(request);
  const since14 = new Date(Date.now() - 14 * 864e5);

  const [charts, assigned, totalViews, recentViews, viewGroups, recentAssignments] = await Promise.all([
    db.sizeChart.findMany({
      where: { shop },
      orderBy: { updatedAt: "desc" },
      include: { _count: { select: { assignments: true } } },
    }),
    db.chartAssignment.count({ where: { shop } }),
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
    db.chartAssignment.findMany({
      where: { shop },
      orderBy: { createdAt: "desc" },
      take: 5,
      include: { chart: { select: { id: true, name: true } } },
    }),
  ]);

  const total = charts.length;
  const active = charts.filter((c) => c.status === "ACTIVE").length;
  const unassigned = charts.filter((c) => c._count.assignments === 0).length;

  const viewsByChartId = Object.fromEntries(
    viewGroups.map((g) => [g.chartId, g._count._all]),
  );

  const chartPerformance = charts
    .map((c) => ({
      id: c.id,
      name: c.name,
      status: c.status,
      assignments: c._count.assignments,
      views: viewsByChartId[c.id] || 0,
    }))
    .sort((a, b) => b.views - a.views)
    .slice(0, 5);

  const topChart = chartPerformance[0];
  const mostViewed = topChart && topChart.views > 0
    ? { name: topChart.name, views: topChart.views }
    : null;

  const daily = Array.from({ length: 14 }, (_, i) => {
    const d = new Date(Date.now() - (13 - i) * 864e5);
    return { date: d.toISOString().slice(0, 10), views: 0 };
  });
  const dailyMap = Object.fromEntries(daily.map((d) => [d.date, d]));
  for (const ev of recentViews) {
    const key = ev.createdAt.toISOString().slice(0, 10);
    if (dailyMap[key]) dailyMap[key].views++;
  }

  const recentCharts = charts.slice(0, 5).map((c) => ({
    id: c.id,
    name: c.name,
    status: c.status,
    isNew: Math.abs(c.updatedAt.getTime() - c.createdAt.getTime()) < 2000,
    updatedAt: c.updatedAt.toISOString(),
  }));

  const editor = `https://${shop}/admin/themes/current/editor?context=apps&activateAppId=${process.env.SHOPIFY_API_KEY}/size_guide_embed`;

  return {
    shop,
    storeName: formatStoreName(shop),
    plan,
    total,
    active,
    assigned,
    totalViews,
    unassigned,
    mostViewed,
    daily,
    chartPerformance,
    recentCharts,
    recentAssignments: recentAssignments.map((a) => ({
      id: a.id,
      productTitle: a.productTitle,
      chartId: a.chart.id,
      chartName: a.chart.name,
      createdAt: a.createdAt.toISOString(),
    })),
    editor,
  };
};

const StatCard = ({ label, value, subtext }) => (
  <s-box padding="base" border="base" borderRadius="base" background="base">
    <s-stack gap="small-200">
      <s-text color="subdued">{label}</s-text>
      <s-heading>{value}</s-heading>
      {subtext ? <s-text color="subdued">{subtext}</s-text> : null}
    </s-stack>
  </s-box>
);

export default function Overview() {
  const {
    shop,
    storeName,
    plan,
    total,
    active,
    assigned,
    totalViews,
    unassigned,
    mostViewed,
    daily,
    chartPerformance,
    recentCharts,
    recentAssignments,
    editor,
  } = useLoaderData();

  const maxDailyViews = Math.max(1, ...daily.map((d) => d.views));

  const setupSteps = [
    {
      done: total > 0,
      text: "Create your first size chart from a template or from scratch",
      href: "/app/charts/new",
      cta: "Create chart",
    },
    {
      done: active > 0,
      text: "Activate at least one size chart",
      href: "/app/charts",
      cta: "My size charts",
    },
    {
      done: assigned > 0,
      text: "Assign your size chart to products",
      href: "/app/assignments",
      cta: "Assign products",
    },
    {
      done: null,
      text: "Enable the FitSize app embed in your theme (or add the Size Guide block to your product page)",
      href: editor,
      cta: "Open theme editor",
      external: true,
    },
  ];

  return (
    <s-page heading="FitSize Overview">
      <s-button slot="primary-action" variant="primary" href="/app/charts/new">
        Create Size Chart
      </s-button>

      {/* Welcome Section */}
      <s-section>
        <s-stack direction="inline" gap="base" alignItems="center" justifyContent="space-between">
          <s-stack gap="small-200">
            <s-heading>Welcome back, {storeName}</s-heading>
            <s-text color="subdued">
              Store: {shop} · Manage size charts, product assignments, and storefront guide views.
            </s-text>
          </s-stack>
          <s-stack direction="inline" gap="small-200" alignItems="center">
            <s-badge tone={plan === "FREE" ? "neutral" : "success"}>
              {PLANS[plan].label} plan
            </s-badge>
            <s-button href="/app/pricing">
              {plan === "PRO" ? "Manage plan" : "Upgrade plan"}
            </s-button>
          </s-stack>
        </s-stack>
      </s-section>

      {/* Statistics Cards */}
      <s-section heading="Storefront snapshot">
        <s-grid gridTemplateColumns="repeat(auto-fit, minmax(170px, 1fr))" gap="base">
          <StatCard label="Total Size Charts" value={total} />
          <StatCard label="Active Charts" value={active} />
          <StatCard label="Assigned Products" value={assigned} />
          <StatCard label="Total Guide Views" value={totalViews} />
          <StatCard label="Unassigned Charts" value={unassigned} />
          <StatCard
            label="Most Viewed Chart"
            value={mostViewed ? mostViewed.name : "No views yet"}
            subtext={mostViewed ? `${mostViewed.views} views` : undefined}
          />
        </s-grid>
      </s-section>

      {/* Quick Actions */}
      <s-section heading="Quick actions">
        <s-stack direction="inline" gap="base">
          <s-button variant="primary" href="/app/charts/new">Create Size Chart</s-button>
          <s-button href="/app/templates">Browse Templates</s-button>
          <s-button href="/app/assignments">Assign Products</s-button>
          <s-button href="/app/analytics">View Analytics</s-button>
        </s-stack>
      </s-section>

      {/* Analytics Preview */}
      <s-section heading="Analytics preview (last 14 days)">
        <s-stack gap="base">
          <div style={{ display: "flex", alignItems: "flex-end", gap: 4, height: 110 }}>
            {daily.map((d) => (
              <div
                key={d.date}
                title={`${d.date}: ${d.views} views`}
                style={{
                  flex: 1,
                  background: "#111111",
                  borderRadius: 3,
                  minHeight: 3,
                  height: `${(d.views / maxDailyViews) * 100}%`,
                  opacity: d.views ? 1 : 0.14,
                }}
              />
            ))}
          </div>

          {chartPerformance.length === 0 ? (
            <s-text color="subdued">Create a size chart to start tracking chart performance.</s-text>
          ) : (
            <s-table>
              <s-table-header-row>
                <s-table-header>Chart</s-table-header>
                <s-table-header>Status</s-table-header>
                <s-table-header>Assigned Products</s-table-header>
                <s-table-header>Views</s-table-header>
              </s-table-header-row>
              <s-table-body>
                {chartPerformance.map((c) => (
                  <s-table-row key={c.id}>
                    <s-table-cell>
                      <s-link href={`/app/charts/${c.id}`}>{c.name}</s-link>
                    </s-table-cell>
                    <s-table-cell>
                      <s-badge tone={c.status === "ACTIVE" ? "success" : "neutral"}>
                        {c.status === "ACTIVE" ? "Active" : "Draft"}
                      </s-badge>
                    </s-table-cell>
                    <s-table-cell>{c.assignments}</s-table-cell>
                    <s-table-cell>{c.views}</s-table-cell>
                  </s-table-row>
                ))}
              </s-table-body>
            </s-table>
          )}
        </s-stack>
      </s-section>

      {/* Setup Progress */}
      <s-section heading="Setup progress">
        <s-stack gap="base">
          {setupSteps.map((s, i) => (
            <s-stack key={i} direction="inline" gap="base" alignItems="center" justifyContent="space-between">
              <s-stack direction="inline" gap="small-200" alignItems="center">
                {s.done === null ? (
                  <s-badge>Manual</s-badge>
                ) : (
                  <s-badge tone={s.done ? "success" : "neutral"}>
                    {s.done ? "Done" : "To do"}
                  </s-badge>
                )}
                <s-text>{s.text}</s-text>
              </s-stack>
              <s-button href={s.href} target={s.external ? "_blank" : undefined}>
                {s.cta}
              </s-button>
            </s-stack>
          ))}
        </s-stack>
      </s-section>

      {/* Recent Activity */}
      <s-grid gridTemplateColumns="repeat(auto-fit, minmax(300px, 1fr))" gap="base">
        <s-section heading="Recent charts">
          {recentCharts.length === 0 ? (
            <s-text color="subdued">No size charts created yet.</s-text>
          ) : (
            <s-stack gap="small-200">
              {recentCharts.map((c) => (
                <s-stack key={c.id} direction="inline" gap="small-200" alignItems="center" justifyContent="space-between">
                  <s-link href={`/app/charts/${c.id}`}>{c.name}</s-link>
                  <s-text color="subdued">
                    {c.isNew ? "Created" : "Updated"} {formatDate(c.updatedAt)}
                  </s-text>
                </s-stack>
              ))}
            </s-stack>
          )}
        </s-section>

        <s-section heading="Recent product assignments">
          {recentAssignments.length === 0 ? (
            <s-text color="subdued">No products assigned yet.</s-text>
          ) : (
            <s-stack gap="small-200">
              {recentAssignments.map((a) => (
                <s-stack key={a.id} direction="inline" gap="small-200" alignItems="center" justifyContent="space-between">
                  <s-text>
                    {a.productTitle} → <s-link href={`/app/charts/${a.chartId}`}>{a.chartName}</s-link>
                  </s-text>
                  <s-text color="subdued">{formatDate(a.createdAt)}</s-text>
                </s-stack>
              ))}
            </s-stack>
          )}
        </s-section>
      </s-grid>
    </s-page>
  );
}
