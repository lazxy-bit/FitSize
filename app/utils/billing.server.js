import db from "../db.server";
import { getSettings } from "../models/settings.server";
import { enforcePlanLimits } from "../models/chart.server";
import { resyncShop } from "../models/storefront.server";
import { PLANS } from "./plans";

const PARTNER_API_VERSION = "2026-10";
const TIER_RANK = { FREE: 0, BASIC: 1, PRO: 2 };

export const isTestBilling = () => process.env.BILLING_LIVE !== "true";

const ADMIN_APP_PRICING_QUERY = `#graphql
  query FitSizeAdminAppPricingState {
    shop {
      id
    }
    currentAppInstallation {
      app {
        id
        handle
      }
      activeSubscriptions {
        id
        name
        status
        currentPeriodEnd
        lineItems {
          id
          plan {
            pricingDetails {
              __typename
              ... on AppRecurringPricing {
                interval
                planHandle
                price {
                  amount
                  currencyCode
                }
              }
            }
          }
        }
      }
    }
  }
`;

const ACTIVE_SUBSCRIPTION_QUERY = `#graphql
  query FitSizeActiveSubscription($appId: ID!, $shopId: ID!) {
    activeSubscription(appId: $appId, shopId: $shopId) {
      cancelAtEndOfCycle
      items {
        handle
      }
      pendingUpdate {
        items {
          handle
        }
      }
    }
  }
`;

const CANCEL_SUBSCRIPTION_MUTATION = `#graphql
  mutation FitSizeCancelSubscription(
    $appId: ID!
    $shopId: ID!
    $prorate: Boolean!
    $skipFinalUsageCharge: Boolean!
    $deferCancellation: Boolean!
  ) {
    appSubscriptionCancel(
      appId: $appId
      shopId: $shopId
      prorate: $prorate
      skipFinalUsageCharge: $skipFinalUsageCharge
      deferCancellation: $deferCancellation
    ) {
      appSubscription {
        cancelAtEndOfCycle
      }
      userErrors {
        field
        message
      }
    }
  }
`;

export function getPartnerApiConfigurationError() {
  const missing = [];
  const partnerId = process.env.SHOPIFY_PARTNER_ORG_ID;

  if (!partnerId || !/^\d+$/.test(partnerId)) {
    missing.push("SHOPIFY_PARTNER_ORG_ID");
  }
  if (!process.env.SHOPIFY_PARTNER_API_ACCESS_TOKEN) {
    missing.push("SHOPIFY_PARTNER_API_ACCESS_TOKEN");
  }
  if (!process.env.SHOPIFY_FREE_PLAN_HANDLE) {
    missing.push("SHOPIFY_FREE_PLAN_HANDLE");
  }
  if (!process.env.SHOPIFY_BASIC_PLAN_HANDLE) {
    missing.push("SHOPIFY_BASIC_PLAN_HANDLE");
  }
  if (!process.env.SHOPIFY_PRO_PLAN_HANDLE) {
    missing.push("SHOPIFY_PRO_PLAN_HANDLE");
  }

  return missing.length
    ? `Shopify Partner API isn't configured (${missing.join(", ")}).`
    : null;
}

export function isPartnerApiConfigured() {
  return getPartnerApiConfigurationError() === null;
}

async function fetchAdminAppPricing(admin) {
  const response = await admin.graphql(ADMIN_APP_PRICING_QUERY);
  const result = await response.json();

  if (result.errors?.length) {
    throw new Error(result.errors.map((error) => error.message).join("; "));
  }

  const installation = result.data?.currentAppInstallation;
  const app = installation?.app;
  const shopId = result.data?.shop?.id;
  const appHandle = app?.handle || process.env.SHOPIFY_APP_HANDLE;
  if (!app?.id || !shopId || !appHandle) {
    throw new Error(
      "Shopify did not return the app and shop identifiers required for App Pricing. Set SHOPIFY_APP_HANDLE if the app handle is unavailable.",
    );
  }

  return {
    appId: app.id,
    appHandle,
    shopId,
    activeSubscriptions: installation?.activeSubscriptions || [],
  };
}

export async function getShopifyAppIdentity(admin) {
  const { appId, appHandle, shopId } = await fetchAdminAppPricing(admin);
  return { appId, appHandle, shopId };
}

async function partnerApiRequest(query, variables) {
  const partnerId = process.env.SHOPIFY_PARTNER_ORG_ID;
  const accessToken = process.env.SHOPIFY_PARTNER_API_ACCESS_TOKEN;

  const configurationError = getPartnerApiConfigurationError();
  if (configurationError) {
    throw new Error(configurationError);
  }

  const response = await fetch(
    `https://partners.shopify.com/${partnerId}/api/${PARTNER_API_VERSION}/graphql.json`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Shopify-Access-Token": accessToken,
      },
      body: JSON.stringify({ query, variables }),
    },
  );
  const result = await response.json();
  const errors = result.errors?.map((error) => error.message) || [];

  if (!response.ok || errors.length) {
    throw new Error(
      `Shopify Partner API request failed (${response.status}): ${errors.join("; ") || "Unexpected response."}`,
    );
  }
  if (!result.data) {
    throw new Error("Shopify Partner API returned no data.");
  }

  return result.data;
}

function getPlanHandles() {
  return {
    FREE: process.env.SHOPIFY_FREE_PLAN_HANDLE,
    BASIC: process.env.SHOPIFY_BASIC_PLAN_HANDLE,
    PRO: process.env.SHOPIFY_PRO_PLAN_HANDLE,
  };
}

function resolvePlan(items, label) {
  const handles = getPlanHandles();
  const configured = Object.entries(handles).filter(([, handle]) => handle);
  const itemHandles = (items || []).map((item) => item.handle);
  const match = configured.find(([, handle]) => itemHandles.includes(handle));

  if (match) return match[0];

  const missing = Object.entries(handles)
    .filter(([, handle]) => !handle)
    .map(([plan]) => `SHOPIFY_${plan}_PLAN_HANDLE`);
  const detail = missing.length
    ? ` Configure ${missing.join(", ")} using the plan handles from Shopify Partner Dashboard.`
    : ` The returned plan handle(s) were: ${itemHandles.join(", ") || "none"}.`;
  throw new Error(`Unable to identify the ${label} Shopify App Pricing plan.${detail}`);
}

function matchPlanByText(value) {
  if (!value) return null;
  const normalized = String(value).trim().toLowerCase();
  if (!normalized) return null;

  const handles = getPlanHandles();
  for (const [planKey, handle] of Object.entries(handles)) {
    if (handle && normalized === handle.trim().toLowerCase()) {
      return planKey;
    }
  }

  if (/\bpro\b/.test(normalized)) return "PRO";
  if (/\bbasic\b/.test(normalized)) return "BASIC";
  if (/\bfree\b/.test(normalized)) return "FREE";
  return null;
}

function resolveAdminSubscriptionPlan(subscription) {
  const lineItems = subscription?.lineItems || [];
  for (const item of lineItems) {
    const details = item?.plan?.pricingDetails;
    if (details?.__typename === "AppRecurringPricing") {
      const byHandle = matchPlanByText(details.planHandle);
      if (byHandle) return byHandle;
    }
  }

  const byName = matchPlanByText(subscription?.name);
  if (byName) return byName;

  for (const item of lineItems) {
    const details = item?.plan?.pricingDetails;
    if (details?.__typename === "AppRecurringPricing" && details.price?.amount != null) {
      const amount = Number(details.price.amount);
      if (!Number.isNaN(amount)) {
        if (amount >= PLANS.PRO.price) return "PRO";
        if (amount >= PLANS.BASIC.price) return "BASIC";
        if (amount === 0) return "FREE";
      }
    }
  }

  return "FREE";
}

function resolvePlanFromAdminSubscriptions(activeSubscriptions) {
  const active = (activeSubscriptions || []).filter(
    (sub) => !sub.status || sub.status === "ACTIVE",
  );
  if (!active.length) {
    return { plan: "FREE", subscription: null };
  }

  let bestSub = active[0];
  let bestPlan = "FREE";
  for (const sub of active) {
    const candidate = resolveAdminSubscriptionPlan(sub);
    if ((TIER_RANK[candidate] ?? 0) >= (TIER_RANK[bestPlan] ?? 0)) {
      bestPlan = candidate;
      bestSub = sub;
    }
  }
  return { plan: bestPlan, subscription: bestSub };
}

export async function getAppPricingState(admin) {
  const { appId, appHandle, shopId, activeSubscriptions } =
    await fetchAdminAppPricing(admin);

  if (isPartnerApiConfigured()) {
    try {
      const data = await partnerApiRequest(ACTIVE_SUBSCRIPTION_QUERY, {
        appId,
        shopId,
      });
      if (!Object.prototype.hasOwnProperty.call(data, "activeSubscription")) {
        throw new Error("Shopify Partner API did not return the active subscription field.");
      }
      const subscription = data.activeSubscription;
      const plan = subscription ? resolvePlan(subscription.items, "active") : "FREE";
      const pendingPlan = subscription?.pendingUpdate?.items?.length
        ? resolvePlan(subscription.pendingUpdate.items, "pending")
        : null;

      return {
        appId,
        appHandle,
        shopId,
        subscription,
        plan,
        pendingPlan,
        cancelAtEndOfCycle: Boolean(subscription?.cancelAtEndOfCycle),
        source: "partner",
      };
    } catch (error) {
      console.warn(
        "Partner API subscription lookup failed; falling back to Admin API activeSubscriptions:",
        error instanceof Error ? error.message : error,
      );
    }
  }

  const { plan, subscription } = resolvePlanFromAdminSubscriptions(activeSubscriptions);
  return {
    appId,
    appHandle,
    shopId,
    subscription,
    plan,
    pendingPlan: null,
    cancelAtEndOfCycle: false,
    source: "admin",
  };
}

export async function cancelAppPricingSubscription(appId, shopId) {
  const data = await partnerApiRequest(CANCEL_SUBSCRIPTION_MUTATION, {
    appId,
    shopId,
    prorate: false,
    skipFinalUsageCharge: false,
    deferCancellation: true,
  });
  const result = data.appSubscriptionCancel;
  if (!result) {
    throw new Error("Shopify Partner API did not return a cancellation result.");
  }
  if (result.userErrors?.length) {
    throw new Error(result.userErrors.map((error) => error.message).join("; "));
  }
  if (!result.appSubscription?.cancelAtEndOfCycle) {
    throw new Error("Shopify did not confirm that cancellation was scheduled.");
  }
}

// When the plan changed since last visit, enforce limits and refresh storefront data.
export async function syncPlan(admin, shop, plan) {
  const settings = await getSettings(shop);
  if (settings.plan === plan) return;
  await enforcePlanLimits(shop, plan);
  await resyncShop(admin, shop, plan);
  await db.shopSettings.update({ where: { shop }, data: { plan } });
}
