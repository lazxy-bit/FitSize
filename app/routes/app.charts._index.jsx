import { useEffect } from "react";
import { useFetcher, useLoaderData } from "react-router";
import { getContext } from "../utils/context.server";
import { duplicateChart, listCharts, removeChart, setChartStatus } from "../models/chart.server";

export const loader = async ({ request }) => {
  const { shop, plan } = await getContext(request);
  return { plan, charts: await listCharts(shop) };
};

export const action = async ({ request }) => {
  const { admin, shop, plan } = await getContext(request);
  const form = await request.formData();
  const id = String(form.get("id") || "");
  switch (form.get("intent")) {
    case "duplicate": return duplicateChart(shop, id);
    case "delete": return removeChart({ admin, shop, id });
    case "activate": return setChartStatus({ admin, shop, plan, id, status: "ACTIVE" });
    case "deactivate": return setChartStatus({ admin, shop, plan, id, status: "DRAFT" });
    default: return { ok: false, error: "Unknown action." };
  }
};

function Row({ chart }) {
  const f = useFetcher();
  const busy = f.state !== "idle";
  const run = (intent) => f.submit({ intent, id: chart.id }, { method: "post" });
  useEffect(() => {
    if (f.data?.error) shopify.toast.show(f.data.error, { isError: true });
  }, [f.data]);
  return (
    <s-table-row>
      <s-table-cell><s-link href={`/app/charts/${chart.id}`}>{chart.name}</s-link></s-table-cell>
      <s-table-cell>{chart.category.charAt(0) + chart.category.slice(1).toLowerCase()}</s-table-cell>
      <s-table-cell><s-badge tone={chart.status === "ACTIVE" ? "success" : "neutral"}>{chart.status === "ACTIVE" ? "Active" : "Draft"}</s-badge></s-table-cell>
      <s-table-cell>{chart._count.assignments}</s-table-cell>
      <s-table-cell>
        <s-stack direction="inline" gap="small-200">
          <s-button href={`/app/charts/${chart.id}`}>Edit</s-button>
          <s-button disabled={busy ? "true" : undefined} onClick={() => run(chart.status === "ACTIVE" ? "deactivate" : "activate")}>{chart.status === "ACTIVE" ? "Deactivate" : "Activate"}</s-button>
          <s-button disabled={busy ? "true" : undefined} onClick={() => run("duplicate")}>Duplicate</s-button>
          <s-button tone="critical" disabled={busy ? "true" : undefined} onClick={() => window.confirm(`Delete "${chart.name}"? This also removes it from its products.`) && run("delete")}>Delete</s-button>
        </s-stack>
      </s-table-cell>
    </s-table-row>
  );
}

export default function Charts() {
  const { charts } = useLoaderData();
  return (
    <s-page heading="My Size Charts">
      <s-button slot="primary-action" variant="primary" href="/app/charts/new">Create size chart</s-button>
      {charts.length === 0 ? (
        <s-section>
          <s-stack gap="base" alignItems="center">
            <s-heading>No size charts yet</s-heading>
            <s-paragraph>Start from a ready-made template or build your own chart.</s-paragraph>
            <s-stack direction="inline" gap="base">
              <s-button variant="primary" href="/app/templates">Browse templates</s-button>
              <s-button href="/app/charts/new">Start from scratch</s-button>
            </s-stack>
          </s-stack>
        </s-section>
      ) : (
        <s-section padding="none">
          <s-table>
            <s-table-header-row>
              <s-table-header>Name</s-table-header><s-table-header>Category</s-table-header>
              <s-table-header>Status</s-table-header><s-table-header>Products</s-table-header><s-table-header>Actions</s-table-header>
            </s-table-header-row>
            <s-table-body>{charts.map((c) => <Row key={c.id} chart={c} />)}</s-table-body>
          </s-table>
        </s-section>
      )}
    </s-page>
  );
}
