import { authenticate } from "../shopify.server";
import { getPlan, syncPlan } from "./billing.server";

export async function getContext(request) {
  const { admin, session, billing } = await authenticate.admin(request);
  const plan = await getPlan(billing);
  await syncPlan(admin, session.shop, plan);
  return { admin, billing, shop: session.shop, plan };
}
