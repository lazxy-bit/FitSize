import { useEffect } from "react";
import { redirect, useFetcher, useLoaderData, useSearchParams } from "react-router";
import { getContext } from "../utils/context.server";
import { getChart, saveChart } from "../models/chart.server";
import { getSettings } from "../models/settings.server";
import { validateChartInput } from "../utils/validation.server";
import { blankChart, getTemplate, templateToChart } from "../utils/templates";
import { PLANS } from "../utils/plans";
import ChartEditor from "../components/ChartEditor";

export const loader = async ({ request, params }) => {
  const { shop, plan } = await getContext(request);
  if (params.id === "new") {
    const key = new URL(request.url).searchParams.get("template");
    const tpl = key ? getTemplate(key) : null;
    if (tpl && tpl.tier === "PRO" && !PLANS[plan].allTemplates) throw redirect("/app/pricing");
    const settings = await getSettings(shop);
    return { plan, isNew: true, chart: tpl ? templateToChart(tpl) : blankChart(settings.defaultUnit) };
  }
  const chart = await getChart(shop, params.id);
  if (!chart) throw new Response("Size chart not found", { status: 404 });
  return { plan, isNew: false, chart };
};

export const action = async ({ request, params }) => {
  const { admin, shop, plan } = await getContext(request);
  const form = await request.formData();
  const { errors, data } = validateChartInput(form.get("payload"));
  if (errors.length) return { errors };
  const result = await saveChart({ admin, shop, plan, id: params.id === "new" ? null : params.id, data });
  if (!result.ok) return { errors: [result.error] };
  return redirect(`/app/charts/${result.id}?saved=1`);
};

export default function ChartPage() {
  const { plan, isNew, chart } = useLoaderData();
  const fetcher = useFetcher();
  const [params] = useSearchParams();
  useEffect(() => {
    if (params.get("saved")) shopify.toast.show("Size chart saved");
  }, [params]);
  return (
    <s-page heading={isNew ? "Create size chart" : chart.name || "Edit size chart"}>
      <s-link slot="breadcrumb-actions" href="/app/charts">My Size Charts</s-link>
      <ChartEditor
        key={chart.id || "new"}
        initial={chart}
        plan={plan}
        errors={fetcher.data?.errors}
        saving={fetcher.state !== "idle"}
        onSave={(c) => fetcher.submit({ payload: JSON.stringify(c) }, { method: "post" })}
      />
    </s-page>
  );
}
