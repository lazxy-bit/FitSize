import { authenticate } from "../shopify.server";
import {
  getAppPricingState,
  getPartnerApiConfigurationError,
  syncPlan,
} from "./billing.server";

export async function getContext(request) {
  const { admin, session } = await authenticate.admin(request);
  if (getPartnerApiConfigurationError()) {
    return {
      admin,
      shop: session.shop,
      plan: "FREE",
      pendingPlan: null,
      cancelAtEndOfCycle: false,
      billingVerified: false,
    };
  }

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
}
