import {
  Form,
  Link,
  useActionData,
  useLoaderData,
  useNavigation,
  useRouteError,
} from "react-router";
import { boundary } from "@shopify/shopify-app-react-router/server";
import { authenticate } from "../shopify.server";
import { getContext } from "../utils/context.server";
import {
  cancelAppPricingSubscription,
  getAppPricingState,
  isPartnerApiConfigured,
  isTestBilling,
  syncPlan,
} from "../utils/billing.server";
import { BILLING_PLAN_NAMES, PLANS } from "../utils/plans";
import {
  DatabaseErrorFallback,
  isDatabaseConnectionError,
} from "../components/DatabaseErrorFallback";
import "../styles/atelier-pricing.css";

const COMPARISON_ROWS = [
  { feature: "Active size charts", free: "1", basic: "10", pro: "Unlimited" },
  { feature: "Templates", free: "3 free", basic: "All 6 standard", pro: "All templates" },
  { feature: "Storefront size guide popup", free: "Included", basic: "Included", pro: "Included" },
  { feature: "Custom colors, fonts and table styles", free: "—", basic: "Included", pro: "Included" },
  { feature: "Pet & animal charts", free: "—", basic: "—", pro: "Included" },
  { feature: "Smart size recommendations", free: "—", basic: "—", pro: "Included" },
  { feature: "Analytics", free: "Basic", basic: "Basic", pro: "Advanced" },
];

function formatBillingError(thrown, fallbackMessage) {
  if (thrown && typeof thrown === "object" && Array.isArray(thrown.errorData) && thrown.errorData.length) {
    const details = thrown.errorData
      .map((item) => (item && typeof item === "object" ? item.message : String(item)))
      .filter(Boolean)
      .join("; ");
    if (details.toLowerCase().includes("managed pricing")) {
      return `${details} To open Shopify's direct charge approval screen instead of the "Select a plan" page, switch your app from Managed pricing to Manual pricing (Billing API) in Shopify Partner Dashboard.`;
    }
    if (details) return details;
  }
  return thrown instanceof Error ? thrown.message : fallbackMessage;
}

export const loader = async ({ request }) => {
  const { plan, pendingPlan, cancelAtEndOfCycle, billingVerified } = await getContext(request);
  const url = new URL(request.url);
  return {
    plan,
    pendingPlan,
    cancelAtEndOfCycle,
    planApprovalReturned:
      billingVerified &&
      (url.searchParams.has("charge_id") || url.searchParams.has("plan_handle")),
    cancellationScheduled: url.searchParams.get("billing") === "cancel-scheduled",
    cancelledToFree: url.searchParams.get("billing") === "cancelled",
  };
};

export const action = async ({ request }) => {
  const { admin, session, billing, redirect } = await authenticate.admin(request);
  const form = await request.formData();
  const intent = String(form.get("intent") || "");
  const isTest = isTestBilling();

  if (intent === "select-plan") {
    const target = String(form.get("plan"));
    if (!["BASIC", "PRO"].includes(target)) return { error: "Invalid plan." };

    try {
      await billing.request({
        plan: BILLING_PLAN_NAMES[target],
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
      return {
        error: formatBillingError(thrown, "Unable to start Shopify billing approval."),
      };
    }
  }

  if (intent === "cancel") {
    try {
      const { appSubscriptions } = await billing.check({
        plans: Object.values(BILLING_PLAN_NAMES),
        isTest,
      });

      if (appSubscriptions.length) {
        for (const subscription of appSubscriptions) {
          await billing.cancel({
            subscriptionId: subscription.id,
            isTest,
            prorate: true,
          });
        }
        await syncPlan(admin, session.shop, "FREE");
        return redirect("/app/pricing?billing=cancelled");
      }

      const state = await getAppPricingState(admin);
      if (!state.subscription || state.plan === "FREE") {
        return { error: "No active paid Shopify subscription was found." };
      }

      if (isPartnerApiConfigured() && state.source === "partner") {
        if (state.cancelAtEndOfCycle) {
          return { error: "Cancellation is already scheduled for the end of the billing cycle." };
        }
        await cancelAppPricingSubscription(state.appId, state.shopId);
        return redirect("/app/pricing?billing=cancel-scheduled");
      }

      await billing.cancel({
        subscriptionId: state.subscription.id,
        isTest,
        prorate: true,
      });
      await syncPlan(admin, session.shop, "FREE");
      return redirect("/app/pricing?billing=cancelled");
    } catch (e) {
      if (e instanceof Response) throw e;
      return { error: formatBillingError(e, "Unable to cancel subscription.") };
    }
  }

  return null;
};

export default function Pricing() {
  const {
    plan,
    pendingPlan,
    cancelAtEndOfCycle,
    planApprovalReturned,
    cancellationScheduled,
    cancelledToFree,
  } = useLoaderData();
  const actionData = useActionData();
  const navigation = useNavigation();
  const busy = navigation.state !== "idle";

  return (
    <div className="fs-page-wrap fs-pricing-page">
      <div className="fs-page-container fs-pricing-container">
        <header className="fs-pricing-hero">
          <div>
            <Link to="/app/settings" className="fs-pricing-back">
              <span aria-hidden="true">←</span> Settings
            </Link>
            <p className="fs-pricing-kicker">FitSize · Atelier Membership</p>
            <h1 className="fs-pricing-title">
              Find your <em>fit.</em>
            </h1>
            <p className="fs-pricing-subtitle">
              Thoughtful tools for every stage of your store, from your first size guide to a complete fitting experience.
            </p>
          </div>
          <div className="fs-pricing-cadence">
            <span className="fs-pricing-cadence-dot" />
            Billed monthly through Shopify
          </div>
        </header>

        {actionData?.error ? (
          <div className="fs-pricing-notice fs-pricing-notice--error" role="alert">
            <span className="fs-pricing-notice-icon" aria-hidden="true">!</span>
            <span>{actionData.error}</span>
          </div>
        ) : null}
        {cancelledToFree ? (
          <div className="fs-pricing-notice fs-pricing-notice--success" role="status">
            Your subscription has been cancelled and your store is back on the Free plan.
          </div>
        ) : null}
        {cancellationScheduled ? (
          <div className="fs-pricing-notice fs-pricing-notice--success" role="status">
            Your cancellation is scheduled. Your current plan remains active through the end of this billing cycle.
          </div>
        ) : null}
        {planApprovalReturned ? (
          <div className="fs-pricing-notice fs-pricing-notice--success" role="status">
            Shopify returned you from plan approval. Your current subscription status has been refreshed.
          </div>
        ) : null}
        {pendingPlan || cancelAtEndOfCycle ? (
          <div className="fs-pricing-notice fs-pricing-notice--pending" role="status">
            {cancelAtEndOfCycle
              ? "Your plan is scheduled to cancel at the end of the current billing cycle."
              : `Your plan will change to ${PLANS[pendingPlan].label} at the end of the current billing cycle.`}
          </div>
        ) : null}

        <div className="fs-pricing-grid">
          {Object.values(PLANS).map((p) => {
            const isCurrent = plan === p.key;
            return (
              <section
                key={p.key}
                className={`fs-pricing-card fs-pricing-card--${p.key.toLowerCase()}${isCurrent ? " fs-pricing-card--current" : ""}`}
              >
                <div className="fs-pricing-card-main">
                  <div className="fs-pricing-card-heading">
                    <div>
                      <p className="fs-pricing-tier">FitSize {p.label}</p>
                      <h2>{p.label}</h2>
                    </div>
                    {isCurrent ? (
                      <span className="fs-pricing-current">Current plan</span>
                    ) : p.key === "PRO" ? (
                      <span className="fs-pricing-featured">Most complete</span>
                    ) : null}
                  </div>
                  <div className="fs-pricing-price">
                    <span className="fs-pricing-amount">{p.price === 0 ? "$0" : `$${p.price}`}</span>
                    <span className="fs-pricing-period">/ month</span>
                  </div>
                  <p className="fs-pricing-summary">
                    {p.key === "FREE"
                      ? "A considered start for your first size guide."
                      : p.key === "BASIC"
                        ? "More room to refine your fit and your brand."
                        : "The complete FitSize experience for growing catalogs."}
                  </p>
                  <ul className="fs-pricing-features">
                    {p.features.map((feature) => (
                      <li key={feature}>
                        <span className="fs-pricing-check" aria-hidden="true">✓</span>
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="fs-pricing-card-action">
                  {p.key === "FREE" ? (
                    plan !== "FREE" ? (
                      <Form method="post">
                        <input type="hidden" name="intent" value="cancel" />
                        <button
                          type="submit"
                          className="fs-pricing-button fs-pricing-button--secondary"
                          disabled={busy || cancelAtEndOfCycle || pendingPlan === "FREE"}
                        >
                          {busy
                            ? "Scheduling..."
                            : cancelAtEndOfCycle
                              ? "Cancellation Scheduled"
                              : pendingPlan === "FREE"
                                ? "Free Plan Scheduled"
                                : "Return to Free"}
                        </button>
                      </Form>
                    ) : null
                  ) : isCurrent ? null : (
                    <Form method="post">
                      <input type="hidden" name="intent" value="select-plan" />
                      <input type="hidden" name="plan" value={p.key} />
                      <button
                        type="submit"
                        className={`fs-pricing-button${p.key === "PRO" ? " fs-pricing-button--primary" : " fs-pricing-button--secondary"}`}
                        disabled={busy}
                      >
                        {busy
                          ? "Opening Shopify…"
                          : plan === "PRO"
                            ? "Change to Basic"
                            : `Upgrade to ${p.label}`}
                      </button>
                    </Form>
                  )}
                  {!isCurrent ? (
                    <p className="fs-pricing-secure">
                      Plan selection and approval are handled securely by Shopify.
                    </p>
                  ) : null}
                </div>
              </section>
            );
          })}
        </div>

        <section className="fs-pricing-comparison">
          <div className="fs-pricing-comparison-heading">
            <div>
              <p className="fs-pricing-kicker">At a glance</p>
              <h2>Choose what fits your store.</h2>
            </div>
            <span>Every plan is billed monthly</span>
          </div>
          <div className="fs-pricing-table-wrap">
            <table className="fs-pricing-table">
              <thead>
                <tr>
                  <th scope="col">Included features</th>
                  <th scope="col">Free</th>
                  <th scope="col">Basic</th>
                  <th scope="col">Pro</th>
                </tr>
              </thead>
              <tbody>
                {COMPARISON_ROWS.map((row) => (
                  <tr key={row.feature}>
                    <th scope="row">{row.feature}</th>
                    <td>{row.free}</td>
                    <td>{row.basic}</td>
                    <td>{row.pro}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <p className="fs-pricing-footnote">
          Payments are processed by Shopify. If your plan changes and you exceed its active chart limit, the oldest charts remain active and the rest become drafts.
        </p>
      </div>
    </div>
  );
}

export function ErrorBoundary() {
  const error = useRouteError();
  if (!(error instanceof Response) && isDatabaseConnectionError(error)) {
    return <DatabaseErrorFallback />;
  }
  return boundary.error(error);
}

export const headers = (headersArgs) => boundary.headers(headersArgs);
