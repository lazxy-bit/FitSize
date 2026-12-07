import { useState } from "react";
import { Form, Link, useActionData, useLoaderData, useNavigation, useRouteError } from "react-router";
import { boundary } from "@shopify/shopify-app-react-router/server";
import { authenticate } from "../shopify.server";
import { getContext } from "../utils/context.server";
import { isTestBilling, syncPlan } from "../utils/billing.server";
import { BILLING_PLAN_NAMES, PLANS } from "../utils/plans";

const COMPARISON_ROWS = [
  { feature: "Active Size Charts", free: "1 chart", basic: "10 charts", pro: "Unlimited" },
  { feature: "Standard Templates (Men, Women, Shoes)", free: "Included", basic: "Included", pro: "Included" },
  { feature: "Kids, Bra & Ring Templates", free: "—", basic: "Included", pro: "Included" },
  { feature: "Pets & Animals Size Charts", free: "—", basic: "Included", pro: "Included" },
  { feature: "Design Studio (Colors, Fonts, Table Styles)", free: "Default", basic: "Included", pro: "Included" },
  { feature: "Smart Size Recommendations", free: "—", basic: "—", pro: "Included" },
  { feature: "Advanced Analytics", free: "—", basic: "—", pro: "Included" },
];

export const loader = async ({ request }) => {
  const { plan } = await getContext(request);
  return { plan };
};

export const action = async ({ request }) => {
  const { admin, session, billing, redirect } = await authenticate.admin(request);
  const form = await request.formData();
  const isTest = isTestBilling();
  const intent = String(form.get("intent") || "");

  if (intent === "subscribe") {
    const target = String(form.get("plan"));
    const billingInterval = String(form.get("interval") || "monthly");
    if (!["BASIC", "PRO"].includes(target)) return { error: "Invalid plan." };
    const planKey = billingInterval === "yearly" ? `${target}_ANNUAL` : target;

    try {
      await billing.request({
        plan: BILLING_PLAN_NAMES[planKey],
        isTest,
      });
    } catch (thrown) {
      if (thrown instanceof Response) {
        const targetUrl =
          thrown.headers.get("X-Shopify-API-Request-Failure-Reauthorize-Url") ||
          thrown.headers.get("Location");
        if (targetUrl) {
          return redirect(targetUrl, { target: "_top" });
        }
        throw thrown;
      }
      return { error: thrown?.message || "Unable to start Shopify billing approval." };
    }
  }

  if (intent === "cancel") {
    try {
      const { appSubscriptions } = await billing.check({
        plans: Object.values(BILLING_PLAN_NAMES),
        isTest,
      });
      for (const s of appSubscriptions) {
        await billing.cancel({ subscriptionId: s.id, isTest, prorate: true });
      }
      await syncPlan(admin, session.shop, "FREE");
      return redirect("/app/pricing");
    } catch (e) {
      if (e instanceof Response) throw e;
      return { error: e?.message || "Unable to cancel subscription." };
    }
  }

  return null;
};

export default function Pricing() {
  const { plan } = useLoaderData();
  const actionData = useActionData();
  const navigation = useNavigation();
  const [interval, setInterval] = useState("monthly");
  const busy = navigation.state !== "idle";

  return (
    <div className="fs-page-wrap">
      <div className="fs-page-container">
        <header className="fs-page-header">
          <div>
            <p className="fs-eyebrow">
              <Link to="/app/settings" className="fs-link" style={{ fontSize: 11, letterSpacing: "0.18em" }}>
                ← SETTINGS
              </Link>
            </p>
            <h1 className="fs-page-title">Pricing &amp; Plans</h1>
            <p className="fs-page-subtitle">
              Choose the FitSize plan that fits your catalog. Billed securely through Shopify.
            </p>
          </div>
          <div className="fs-filter-pills" role="group" aria-label="Billing interval display">
            <button
              type="button"
              className={`fs-pill ${interval === "monthly" ? "fs-pill--active" : ""}`}
              onClick={() => setInterval("monthly")}
            >
              Monthly
            </button>
            <button
              type="button"
              className={`fs-pill ${interval === "yearly" ? "fs-pill--active" : ""}`}
              onClick={() => setInterval("yearly")}
            >
              Yearly (12 mo)
            </button>
          </div>
        </header>

        {actionData?.error ? (
          <div className="fs-banner fs-banner--error" role="alert">
            {actionData.error}
          </div>
        ) : null}

        <div className="fs-grid-3">
          {Object.values(PLANS).map((p) => {
            const isCurrent = plan === p.key;
            return (
              <section
                key={p.key}
                className={`fs-card ${isCurrent ? "fs-card--ivory" : ""}`}
                style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", gap: 18 }}
              >
                <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                  <div className="fs-toolbar">
                    <h2 className="fs-card-title" style={{ marginBottom: 0 }}>{p.label}</h2>
                    {isCurrent ? <span className="fs-badge fs-badge--active">Current Plan</span> : null}
                  </div>
                  <div style={{ fontFamily: '"Cormorant Garamond", Georgia, serif', fontSize: 38, fontWeight: 500 }}>
                    {p.price === 0
                      ? "Free"
                      : interval === "yearly"
                        ? `$${p.price * 12} / yr`
                        : `$${p.price} / mo`}
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 8, fontSize: 14 }}>
                    {p.features.map((f) => (
                      <span key={f}>✓ {f}</span>
                    ))}
                  </div>
                </div>

                <div>
                  {p.key === "FREE" ? (
                    plan !== "FREE" ? (
                      <Form method="post">
                        <input type="hidden" name="intent" value="cancel" />
                        <button type="submit" className="fs-btn" disabled={busy}>
                          {busy ? "Updating..." : "Downgrade to Free"}
                        </button>
                      </Form>
                    ) : null
                  ) : isCurrent ? null : (
                    <Form method="post">
                      <input type="hidden" name="intent" value="subscribe" />
                      <input type="hidden" name="plan" value={p.key} />
                      <input type="hidden" name="interval" value={interval} />
                      <button type="submit" className="fs-btn fs-btn--primary" disabled={busy}>
                        {busy
                          ? "Redirecting..."
                          : plan === "PRO"
                            ? "Switch to Basic"
                            : `Upgrade to ${p.label}`}
                      </button>
                    </Form>
                  )}
                </div>
              </section>
            );
          })}
        </div>

        <section className="fs-table-wrap">
          <div style={{ padding: "18px 20px 8px" }}>
            <h2 className="fs-card-title" style={{ marginBottom: 0 }}>Feature Comparison</h2>
          </div>
          <table className="fs-table">
            <thead>
              <tr>
                <th>Feature</th>
                <th>Free</th>
                <th>Basic</th>
                <th>Pro</th>
              </tr>
            </thead>
            <tbody>
              {COMPARISON_ROWS.map((r) => (
                <tr key={r.feature}>
                  <td style={{ fontWeight: 500 }}>{r.feature}</td>
                  <td>{r.free}</td>
                  <td>{r.basic}</td>
                  <td>{r.pro}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <p className="fs-muted" style={{ margin: 0 }}>
          Charges are billed through Shopify. If a downgrade leaves you over your plan&apos;s active chart limit, your oldest charts stay active and the rest become drafts.
        </p>
      </div>
    </div>
  );
}

export function ErrorBoundary() {
  return boundary.error(useRouteError());
}

export const headers = (headersArgs) => boundary.headers(headersArgs);
