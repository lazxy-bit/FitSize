// Mandatory privacy webhooks. FitSize stores no customer personal data, so only shop/redact deletes anything.
import db from "../db.server";
import { authenticate } from "../shopify.server";

export const action = async ({ request }) => {
  const { topic, shop } = await authenticate.webhook(request);
  if (String(topic).toUpperCase().replace("/", "_") === "SHOP_REDACT") {
    await db.$transaction([
      db.chartAssignment.deleteMany({ where: { shop } }),
      db.sizeChart.deleteMany({ where: { shop } }),
      db.analyticsEvent.deleteMany({ where: { shop } }),
      db.shopSettings.deleteMany({ where: { shop } }),
      db.session.deleteMany({ where: { shop } }),
    ]);
  }
  return new Response();
};
