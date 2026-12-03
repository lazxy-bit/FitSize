import { useLoaderData } from "react-router";
import { getContext } from "../utils/context.server";
import { PLANS } from "../utils/plans";
import { TEMPLATES } from "../utils/templates";
import ChartTable from "../components/ChartTable";

export const loader = async ({ request }) => {
  const { plan } = await getContext(request);
  return { plan };
};

export default function Templates() {
  const { plan } = useLoaderData();
  const unlocked = PLANS[plan].allTemplates;
  return (
    <s-page heading="Templates">
      {!unlocked ? (
        <s-banner tone="info" heading="Pro templates need a paid plan">
          Kids, Bra and Ring templates are included in the Basic and Pro plans. <s-link href="/app/pricing">View plans</s-link>
        </s-banner>
      ) : null}
      <s-grid gridTemplateColumns="repeat(auto-fit, minmax(340px, 1fr))" gap="base">
        {TEMPLATES.map((t) => {
          const locked = t.tier === "PRO" && !unlocked;
          return (
            <s-section key={t.key}>
              <s-stack gap="base">
                <s-stack direction="inline" gap="small-200" alignItems="center" justifyContent="space-between">
                  <s-heading>{t.name}</s-heading>
                  <s-badge tone={t.tier === "FREE" ? "success" : "attention"}>{t.tier === "FREE" ? "Free" : "Pro"}</s-badge>
                </s-stack>
                <s-text color="subdued">{t.description}</s-text>
                <ChartTable columns={t.columns} rows={t.rows.slice(0, 3)} style={null} unit={t.unit} viewUnit={t.unit} />
                {locked
                  ? <s-button href="/app/pricing">Upgrade to use</s-button>
                  : <s-button variant="primary" href={`/app/charts/new?template=${t.key}`}>Use template</s-button>}
              </s-stack>
            </s-section>
          );
        })}
      </s-grid>
    </s-page>
  );
}
