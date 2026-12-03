// Storefront analytics beacon, reached through the Shopify app proxy: /apps/fitsize/track
import db from "../db.server";
import { authenticate } from "../shopify.server";

const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

export const action = async ({ request }) => {
  const { session } = await authenticate.public.appProxy(request); // verifies Shopify's signature
  if (!session) return json({ ok: false }, 401);
  let body;
  try { body = await request.json(); } catch { return json({ ok: false }, 400); }
  const type = body?.type;
  if (!["VIEW", "RECOMMENDATION"].includes(type)) return json({ ok: false }, 400);
  const chartId = typeof body.chartId === "string" ? body.chartId.slice(0, 40) : null;
  const chart = chartId ? await db.sizeChart.findFirst({ where: { id: chartId, shop: session.shop }, select: { id: true } }) : null;
  if (!chart) return json({ ok: false }, 404);
  const productId = /^\d{1,20}$/.test(String(body.productId)) ? `gid://shopify/Product/${body.productId}` : null;
  await db.analyticsEvent.create({ data: { shop: session.shop, chartId: chart.id, productId, type } });
  return json({ ok: true });
};
