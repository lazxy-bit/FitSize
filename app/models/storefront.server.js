// Mirrors active charts to an app-owned product metafield that the theme extension reads in Liquid.
import db from "../db.server";
import { PLANS } from "../utils/plans";
import { DEFAULT_STYLE } from "../utils/style";
import { parseChart } from "./serialize.server";
import { getSettings } from "./settings.server";

const NAMESPACE = "$app:fitsize";
const KEY = "chart";

async function gql(admin, query, variables) {
  const res = await admin.graphql(query, { variables });
  const json = await res.json();
  if (json.errors?.length) throw new Error(json.errors.map((e) => e.message).join("; "));
  return json.data;
}

export function buildPayload(chart, settings, plan) {
  const caps = PLANS[plan] || PLANS.FREE;
  return {
    id: chart.id,
    name: chart.name,
    category: chart.category,
    templateKey: chart.templateKey,
    unit: chart.unit,
    columns: chart.columns,
    rows: chart.rows,
    style: caps.customization ? chart.style : DEFAULT_STYLE,
    howToMeasure: chart.howToMeasure || "",
    recommend: caps.recommendations && chart.recommendEnabled,
    settings: { buttonText: settings.buttonText, buttonColor: settings.primaryColor, defaultUnit: settings.defaultUnit, font: settings.fontFamily },
  };
}

const chunks = (arr, n) => Array.from({ length: Math.ceil(arr.length / n) }, (_, i) => arr.slice(i * n, i * n + n));

async function setMetafields(admin, productIds, value) {
  for (const group of chunks(productIds, 25)) {
    const data = await gql(admin,
      `#graphql
      mutation FitSizeSet($metafields: [MetafieldsSetInput!]!) {
        metafieldsSet(metafields: $metafields) { userErrors { field message } }
      }`,
      { metafields: group.map((ownerId) => ({ ownerId, namespace: NAMESPACE, key: KEY, type: "json", value })) });
    const errs = data.metafieldsSet.userErrors;
    if (errs.length) throw new Error(errs.map((e) => e.message).join("; "));
  }
}

export async function deleteMetafields(admin, productIds) {
  for (const group of chunks(productIds, 25)) {
    const data = await gql(admin,
      `#graphql
      mutation FitSizeDelete($metafields: [MetafieldIdentifierInput!]!) {
        metafieldsDelete(metafields: $metafields) { userErrors { field message } }
      }`,
      { metafields: group.map((ownerId) => ({ ownerId, namespace: NAMESPACE, key: KEY })) });
    const errs = data.metafieldsDelete.userErrors;
    if (errs.length) throw new Error(errs.map((e) => e.message).join("; "));
  }
}

export async function resyncChart(admin, shop, chartId, plan) {
  const raw = await db.sizeChart.findFirst({ where: { id: chartId, shop }, include: { assignments: true } });
  if (!raw || !raw.assignments.length) return;
  const ids = raw.assignments.map((a) => a.productId);
  if (raw.status === "ACTIVE") {
    const settings = await getSettings(shop);
    await setMetafields(admin, ids, JSON.stringify(buildPayload(parseChart(raw), settings, plan)));
  } else {
    await deleteMetafields(admin, ids);
  }
}

export async function resyncShop(admin, shop, plan) {
  const charts = await db.sizeChart.findMany({ where: { shop, assignments: { some: {} } }, select: { id: true } });
  for (const c of charts) await resyncChart(admin, shop, c.id, plan);
}
