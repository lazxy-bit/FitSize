import { Form, useLoaderData } from "react-router";
import { getContext } from "../utils/context.server";
import { isTestBilling } from "../utils/billing.server";
import { BILLING_PLAN_NAMES, PLANS } from "../utils/plans";

export const loader = async ({ request }) => {
  const { plan } = await getContext(request);
  return { plan };
};

export const action = async ({ request }) => {
  const { billing, plan } = await getContext(request);
  const form = await request.formData();
  const isTest = isTestBilling();
  if (form.get("intent") === "subscribe") {
    const target = String(form.get("plan"));
    if (!["BASIC", "PRO"].includes(target)) return { error: "Invalid plan." };
    if (target === plan) return null;
    await billing.request({ plan: BILLING_PLAN_NAMES[target], isTest }); // throws a redirect to Shopify's approval page
  }
  if (form.get("intent") === "cancel") {
    const { appSubscriptions } = await billing.check({ plans: Object.values(BILLING_PLAN_NAMES), isTest });
    for (const s of appSubscriptions) await billing.cancel({ subscriptionId: s.id, isTest, prorate: true });
  }
  return null;
};

export default function Pricing() {
  const { plan } = useLoaderData();
  return (
    <s-page heading="Pricing &amp; Plans">
      <s-grid gridTemplateColumns="repeat(auto-fit, minmax(260px, 1fr))" gap="base">
        {Object.values(PLANS).map((p) => (
          <s-section key={p.key}>
            <s-stack gap="base">
              <s-stack direction="inline" gap="small-200" alignItems="center" justifyContent="space-between">
                <s-heading>{p.label}</s-heading>
                {plan === p.key ? <s-badge tone="success">Current plan</s-badge> : null}
              </s-stack>
              <s-heading>{p.price === 0 ? "Free" : `$${p.price} / month`}</s-heading>
              <s-stack gap="small-200">{p.features.map((f) => <s-text key={f}>✓ {f}</s-text>)}</s-stack>
              {p.key === "FREE" ? (
                plan !== "FREE" ? <Form method="post"><input type="hidden" name="intent" value="cancel" /><s-button type="submit">Downgrade to Free</s-button></Form> : null
              ) : plan === p.key ? null : (
                <Form method="post"><input type="hidden" name="intent" value="subscribe" /><input type="hidden" name="plan" value={p.key} />
                  <s-button type="submit" variant="primary">{plan === "PRO" ? "Switch to Basic" : `Upgrade to ${p.label}`}</s-button></Form>
              )}
            </s-stack>
          </s-section>
        ))}
      </s-grid>
      <s-section><s-text color="subdued">Charges are billed through Shopify. If a downgrade leaves you over your plan’s active chart limit, your oldest charts stay active and the rest become drafts.</s-text></s-section>
    </s-page>
  );
}
