import db from "../db.server";
import { PRODUCT_GID } from "../utils/validation.server";
import { deleteMetafields, resyncChart } from "./storefront.server";

export const listAssignments = (shop) =>
  db.chartAssignment.findMany({ where: { shop }, orderBy: { createdAt: "desc" }, include: { chart: { select: { name: true, status: true } } } });

export async function assignProducts({ admin, shop, plan, chartId, products }) {
  const chart = await db.sizeChart.findFirst({ where: { id: chartId, shop } });
  if (!chart) return { ok: false, error: "Chart not found." };
  const valid = (Array.isArray(products) ? products : [])
    .filter((p) => p && PRODUCT_GID.test(p.id))
    .slice(0, 100)
    .map((p) => ({ id: p.id, title: String(p.title || "Untitled product").slice(0, 255) }));
  if (!valid.length) return { ok: false, error: "No valid products selected." };
  for (const p of valid) {
    await db.chartAssignment.upsert({
      where: { shop_productId: { shop, productId: p.id } },
      update: { chartId, productTitle: p.title },
      create: { shop, chartId, productId: p.id, productTitle: p.title },
    });
  }
  await resyncChart(admin, shop, chartId, plan);
  return { ok: true, count: valid.length };
}

export async function unassign({ admin, shop, assignmentId }) {
  const a = await db.chartAssignment.findFirst({ where: { id: assignmentId, shop } });
  if (!a) return { ok: false, error: "Assignment not found." };
  await deleteMetafields(admin, [a.productId]);
  await db.chartAssignment.delete({ where: { id: a.id } });
  return { ok: true };
}
