import db from "../db.server";
import { BILLING_PLAN_NAMES } from "./plans";
import { getSettings } from "../models/settings.server";
import { enforcePlanLimits } from "../models/chart.server";
import { resyncShop } from "../models/storefront.server";

export const isTestBilling = () => process.env.BILLING_LIVE !== "true";

// Shopify Billing is the source of truth for the plan.
export async function getPlan(billing) {
  const { hasActivePayment, appSubscriptions } = await billing.check({
    plans: Object.values(BILLING_PLAN_NAMES),
    isTest: isTestBilling(),
  });
  if (!hasActivePayment) return "FREE";
  const isPro = appSubscriptions.some(
    (s) => s.name === BILLING_PLAN_NAMES.PRO || s.name === BILLING_PLAN_NAMES.PRO_ANNUAL,
  );
  return isPro ? "PRO" : "BASIC";
}

// When the plan changed since last visit, enforce limits and refresh storefront data.
export async function syncPlan(admin, shop, plan) {
  const settings = await getSettings(shop);
  if (settings.plan === plan) return;
  await enforcePlanLimits(shop, plan);
  await resyncShop(admin, shop, plan);
  await db.shopSettings.update({ where: { shop }, data: { plan } });
}
