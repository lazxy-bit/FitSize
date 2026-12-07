import db from "../db.server";
import { canUseCategory, canUseTemplate, PLANS } from "../utils/plans";
import { DEFAULT_STYLE } from "../utils/style";
import { getTemplate } from "../utils/templates";
import { parseChart } from "./serialize.server";
import { deleteMetafields, resyncChart } from "./storefront.server";

export const listCharts = (shop) =>
  db.sizeChart.findMany({
    where: { shop }, orderBy: { updatedAt: "desc" },
    include: { _count: { select: { assignments: true } } },
  });

export async function getChart(shop, id) {
  const c = await db.sizeChart.findFirst({ where: { id, shop } });
  return c ? parseChart(c) : null;
}

export const countActive = (shop, excludeId) =>
  db.sizeChart.count({ where: { shop, status: "ACTIVE", ...(excludeId ? { id: { not: excludeId } } : {}) } });

async function checkLimit(shop, plan, excludeId) {
  const max = PLANS[plan].maxActiveCharts;
  if (max === null) return null;
  const active = await countActive(shop, excludeId);
  return active >= max
    ? `Your ${PLANS[plan].label} plan allows ${max} active chart${max === 1 ? "" : "s"}. Deactivate another chart or upgrade your plan.`
    : null;
}

export async function saveChart({ admin, shop, plan, id, data }) {
  const caps = PLANS[plan];
  if (!canUseCategory(plan, data.category)) {
    return { ok: false, error: "Pet & animal size charts are available on the Pro plan. Please upgrade." };
  }
  if (data.templateKey) {
    const tpl = getTemplate(data.templateKey);
    if (tpl && !canUseTemplate(plan, tpl)) {
      return { ok: false, error: `The ${tpl.name} template requires a ${tpl.tier === "PRO" ? "Pro" : "Basic"} plan.` };
    }
  }
  if (!caps.customization) data.style = DEFAULT_STYLE;
  if (!caps.recommendations) data.recommendEnabled = false;
  if (data.status === "ACTIVE") {
    const msg = await checkLimit(shop, plan, id);
    if (msg) return { ok: false, error: msg };
  }
  const record = {
    name: data.name, category: data.category, templateKey: data.templateKey, unit: data.unit,
    columns: JSON.stringify(data.columns), rows: JSON.stringify(data.rows), style: JSON.stringify(data.style),
    howToMeasure: data.howToMeasure, recommendEnabled: data.recommendEnabled, status: data.status,
  };
  let chart;
  if (id) {
    const existing = await db.sizeChart.findFirst({ where: { id, shop } });
    if (!existing) return { ok: false, error: "Chart not found." };
    chart = await db.sizeChart.update({ where: { id }, data: record });
  } else {
    chart = await db.sizeChart.create({ data: { ...record, shop } });
  }
  await resyncChart(admin, shop, chart.id, plan);
  return { ok: true, id: chart.id };
}

export async function setChartStatus({ admin, shop, plan, id, status }) {
  const chart = await db.sizeChart.findFirst({ where: { id, shop } });
  if (!chart) return { ok: false, error: "Chart not found." };
  if (status === "ACTIVE") {
    const msg = await checkLimit(shop, plan, id);
    if (msg) return { ok: false, error: msg };
  }
  await db.sizeChart.update({ where: { id }, data: { status } });
  await resyncChart(admin, shop, id, plan);
  return { ok: true };
}

export async function duplicateChart(shop, id, plan = "FREE") {
  const c = await db.sizeChart.findFirst({ where: { id, shop } });
  if (!c) return { ok: false, error: "Chart not found." };
  if (!canUseCategory(plan, c.category)) {
    return { ok: false, error: "Upgrade to Pro to duplicate Pet & animal size charts." };
  }
  if (c.templateKey) {
    const tpl = getTemplate(c.templateKey);
    if (tpl && !canUseTemplate(plan, tpl)) {
      return { ok: false, error: `Upgrade to ${tpl.tier === "PRO" ? "Pro" : "Basic"} to duplicate this template.` };
    }
  }
  const { id: _i, createdAt, updatedAt, ...rest } = c;
  await db.sizeChart.create({ data: { ...rest, name: `${c.name} (copy)`.slice(0, 80), status: "DRAFT" } });
  return { ok: true };
}

export async function removeChart({ admin, shop, id }) {
  const c = await db.sizeChart.findFirst({ where: { id, shop }, include: { assignments: true } });
  if (!c) return { ok: false, error: "Chart not found." };
  if (c.assignments.length) await deleteMetafields(admin, c.assignments.map((a) => a.productId));
  await db.sizeChart.delete({ where: { id } });
  return { ok: true };
}

// Keeps the oldest active charts when a plan is downgraded.
export async function enforcePlanLimits(shop, plan) {
  const max = PLANS[plan].maxActiveCharts;
  if (max === null) return;
  const active = await db.sizeChart.findMany({ where: { shop, status: "ACTIVE" }, orderBy: { createdAt: "asc" }, select: { id: true } });
  const extra = active.slice(max).map((c) => c.id);
  if (extra.length) await db.sizeChart.updateMany({ where: { id: { in: extra } }, data: { status: "DRAFT" } });
}
