import { useLoaderData } from "react-router";
import { getContext } from "../utils/context.server";
import { PLANS } from "../utils/plans";
import { getAnalytics } from "../models/analytics.server";

export const loader = async ({ request }) => {
  const { shop, plan } = await getContext(request);
  const advanced = PLANS[plan].advancedAnalytics;
  return { advanced, data: await getAnalytics(shop, advanced) };
};

export default function Analytics() {
  const { advanced, data } = useLoaderData();
  const max = advanced ? Math.max(1, ...data.daily.map((d) => d.views)) : 1;
  return (
    <s-page heading="Analytics">
      <s-section heading="Size guide views">
        <s-grid gridTemplateColumns="repeat(auto-fit, minmax(180px, 1fr))" gap="base">
          <s-box padding="base" border="base" borderRadius="base"><s-text color="subdued">Last 7 days</s-text><s-heading>{data.views7}</s-heading></s-box>
          <s-box padding="base" border="base" borderRadius="base"><s-text color="subdued">Last 30 days</s-text><s-heading>{data.views30}</s-heading></s-box>
          {advanced ? <s-box padding="base" border="base" borderRadius="base"><s-text color="subdued">Size recommendations (30 days)</s-text><s-heading>{data.recs30}</s-heading></s-box> : null}
        </s-grid>
        <s-paragraph color="subdued">A view is counted each time a customer opens the size guide popup. No customer personal data is stored.</s-paragraph>
      </s-section>
      {advanced ? (
        <>
          <s-section heading="Daily views (last 30 days)">
            <div style={{ display: "flex", alignItems: "flex-end", gap: 3, height: 140 }}>
              {data.daily.map((d) => (
                <div key={d.date} title={`${d.date}: ${d.views}`} style={{ flex: 1, background: "#111", borderRadius: 2, minHeight: 2, height: `${(d.views / max) * 100}%`, opacity: d.views ? 1 : 0.15 }} />
              ))}
            </div>
          </s-section>
          <s-section heading="By size chart" padding="none">
            {data.perChart.length === 0 ? <s-box padding="base"><s-text color="subdued">No activity yet.</s-text></s-box> : (
              <s-table>
                <s-table-header-row><s-table-header>Chart</s-table-header><s-table-header>Views</s-table-header><s-table-header>Recommendations</s-table-header></s-table-header-row>
                <s-table-body>{data.perChart.map((c) => (
                  <s-table-row key={c.name}><s-table-cell>{c.name}</s-table-cell><s-table-cell>{c.views}</s-table-cell><s-table-cell>{c.recs}</s-table-cell></s-table-row>
                ))}</s-table-body>
              </s-table>
            )}
          </s-section>
        </>
      ) : (
        <s-section>
          <s-banner tone="info" heading="Advanced analytics">Daily trends, per-chart breakdown and recommendation usage are included in the Pro plan. <s-link href="/app/pricing">Upgrade</s-link></s-banner>
        </s-section>
      )}
    </s-page>
  );
}
