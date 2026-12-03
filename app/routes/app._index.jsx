import { useLoaderData } from "react-router";
import db from "../db.server";
import { getContext } from "../utils/context.server";
import { PLANS } from "../utils/plans";

export const loader = async ({ request }) => {
  const { shop, plan } = await getContext(request);
  const since = new Date(Date.now() - 30 * 864e5);
  const [total, active, assigned, views] = await Promise.all([
    db.sizeChart.count({ where: { shop } }),
    db.sizeChart.count({ where: { shop, status: "ACTIVE" } }),
    db.chartAssignment.count({ where: { shop } }),
    db.analyticsEvent.count({ where: { shop, type: "VIEW", createdAt: { gte: since } } }),
  ]);
  const editor = `https://${shop}/admin/themes/current/editor?context=apps&activateAppId=${process.env.SHOPIFY_API_KEY}/size_guide_embed`;
  return { plan, total, active, assigned, views, editor };
};

const Stat = ({ label, value }) => (
  <s-box padding="base" border="base" borderRadius="base" background="base">
    <s-stack gap="small-200"><s-text color="subdued">{label}</s-text><s-heading>{value}</s-heading></s-stack>
  </s-box>
);

export default function Overview() {
  const { plan, total, active, assigned, views, editor } = useLoaderData();
  const steps = [
    { done: total > 0, text: "Create a size chart from a template or from scratch", href: "/app/templates", cta: "Browse templates" },
    { done: active > 0, text: "Activate at least one chart", href: "/app/charts", cta: "My size charts" },
    { done: assigned > 0, text: "Assign the chart to your products", href: "/app/assignments", cta: "Assign products" },
    { done: null, text: "Enable the FitSize app embed in your theme (or add the Size Guide block to your product page)", href: editor, cta: "Open theme editor", external: true },
  ];
  return (
    <s-page heading="FitSize">
      <s-button slot="primary-action" variant="primary" href="/app/charts/new">Create size chart</s-button>
      <s-section>
        <s-grid gridTemplateColumns="repeat(auto-fit, minmax(180px, 1fr))" gap="base">
          <Stat label="Size charts" value={total} />
          <Stat label="Active charts" value={active} />
          <Stat label="Products with a chart" value={assigned} />
          <Stat label="Guide views (30 days)" value={views} />
        </s-grid>
      </s-section>
      <s-section heading="Get started">
        <s-stack gap="base">
          {steps.map((s, i) => (
            <s-stack key={i} direction="inline" gap="base" alignItems="center" justifyContent="space-between">
              <s-stack direction="inline" gap="small-200" alignItems="center">
                {s.done === null ? <s-badge>Manual</s-badge> : <s-badge tone={s.done ? "success" : "neutral"}>{s.done ? "Done" : "To do"}</s-badge>}
                <s-text>{s.text}</s-text>
              </s-stack>
              <s-button href={s.href} target={s.external ? "_blank" : undefined}>{s.cta}</s-button>
            </s-stack>
          ))}
        </s-stack>
      </s-section>
      <s-section heading="Your plan">
        <s-stack direction="inline" gap="base" alignItems="center">
          <s-badge tone={plan === "FREE" ? "neutral" : "success"}>{PLANS[plan].label}</s-badge>
          <s-link href="/app/pricing">{plan === "PRO" ? "Manage plan" : "Compare plans"}</s-link>
        </s-stack>
      </s-section>
    </s-page>
  );
}
