import { authenticate } from "../shopify.server";
import { getSettings } from "../models/settings.server";
import { getAppPricingState, syncPlan } from "./billing.server";

export async function getContext(request) {
  const { admin, session } = await authenticate.admin(request);

  try {
    const billingState = await getAppPricingState(admin);
    const { plan } = billingState;
    await syncPlan(admin, session.shop, plan);
    return {
      admin,
      shop: session.shop,
      plan,
      pendingPlan: billingState.pendingPlan,
      cancelAtEndOfCycle: billingState.cancelAtEndOfCycle,
      billingVerified: true,
    };
  } catch (error) {
    console.warn(
      "Unable to verify Shopify subscription state; using stored shop plan:",
      error instanceof Error ? error.message : error,
    );
    const settings = await getSettings(session.shop);
    const fallbackPlan = ["FREE", "BASIC", "PRO"].includes(settings.plan)
      ? settings.plan
      : "FREE";
    return {
      admin,
      shop: session.shop,
      plan: fallbackPlan,
      pendingPlan: null,
      cancelAtEndOfCycle: false,
      billingVerified: false,
    };
  }
}
