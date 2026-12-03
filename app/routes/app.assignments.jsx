import { useEffect, useState } from "react";
import { useFetcher, useLoaderData } from "react-router";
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
      try { products = JSON.parse(form.get("products")); } catch { /* handled below */ }
      return await assignProducts({ admin, shop, plan, chartId: String(form.get("chartId")), products });
    }
    if (form.get("intent") === "unassign") return await unassign({ admin, shop, assignmentId: String(form.get("assignmentId")) });
  } catch (e) {
    return { ok: false, error: e.message };
  }
  return { ok: false, error: "Unknown action." };
};

export default function Assignments() {
  const { charts, assignments } = useLoaderData();
  const fetcher = useFetcher();
  const [chartId, setChartId] = useState(charts[0]?.id || "");
  const busy = fetcher.state !== "idle";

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

  if (!charts.length) {
    return (
      <s-page heading="Product Assignments">
        <s-section>
          <s-stack gap="base" alignItems="start">
            <s-paragraph>Create a size chart first, then assign it to products here.</s-paragraph>
            <s-button variant="primary" href="/app/templates">Browse templates</s-button>
          </s-stack>
        </s-section>
      </s-page>
    );
  }

  const selected = charts.find((c) => c.id === chartId);
  return (
    <s-page heading="Product Assignments">
      <s-section heading="Assign a chart to products">
        <s-stack gap="base">
          <s-select label="Size chart" value={chartId} onChange={(e) => setChartId(e.currentTarget.value)}>
            {charts.map((c) => <s-option key={c.id} value={c.id}>{c.name}{c.status === "ACTIVE" ? "" : " (draft)"}</s-option>)}
          </s-select>
          {selected?.status !== "ACTIVE" ? <s-banner tone="warning">This chart is a draft. Products can be assigned, but the size guide only appears on your store once the chart is active.</s-banner> : null}
          <s-text color="subdued">A product can have one chart. Assigning a product that already has a chart replaces it.</s-text>
          <s-button variant="primary" loading={busy ? "true" : undefined} onClick={pick}>Select products</s-button>
        </s-stack>
      </s-section>
      <s-section heading="Assigned products" padding="none">
        {assignments.length === 0 ? (
          <s-box padding="base"><s-text color="subdued">No products assigned yet.</s-text></s-box>
        ) : (
          <s-table>
            <s-table-header-row><s-table-header>Product</s-table-header><s-table-header>Size chart</s-table-header><s-table-header>Status</s-table-header><s-table-header /></s-table-header-row>
            <s-table-body>
              {assignments.map((a) => (
                <s-table-row key={a.id}>
                  <s-table-cell>{a.productTitle}</s-table-cell>
                  <s-table-cell><s-link href={`/app/charts/${a.chartId}`}>{a.chart.name}</s-link></s-table-cell>
                  <s-table-cell><s-badge tone={a.chart.status === "ACTIVE" ? "success" : "neutral"}>{a.chart.status === "ACTIVE" ? "Live" : "Draft"}</s-badge></s-table-cell>
                  <s-table-cell><s-button tone="critical" disabled={busy ? "true" : undefined} onClick={() => fetcher.submit({ intent: "unassign", assignmentId: a.id }, { method: "post" })}>Remove</s-button></s-table-cell>
                </s-table-row>
              ))}
            </s-table-body>
          </s-table>
        )}
      </s-section>
    </s-page>
  );
}
