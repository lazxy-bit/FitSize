import db from "../db.server";

export async function getAnalytics(shop, advanced) {
  await db.analyticsEvent.deleteMany({ where: { shop, createdAt: { lt: new Date(Date.now() - 90 * 864e5) } } });
  const since = new Date(Date.now() - 30 * 864e5);
  const events = await db.analyticsEvent.findMany({
    where: { shop, createdAt: { gte: since } }, select: { type: true, chartId: true, createdAt: true }, take: 50000,
  });
  const views = events.filter((e) => e.type === "VIEW");
  const result = { views30: views.length, views7: views.filter((e) => e.createdAt > new Date(Date.now() - 7 * 864e5)).length };
  if (!advanced) return result;

  const names = Object.fromEntries((await db.sizeChart.findMany({ where: { shop }, select: { id: true, name: true } })).map((c) => [c.id, c.name]));
  const perChart = {};
  for (const e of events) {
    if (!e.chartId) continue;
    perChart[e.chartId] ||= { name: names[e.chartId] || "Deleted chart", views: 0, recs: 0 };
    if (e.type === "VIEW") perChart[e.chartId].views++; else perChart[e.chartId].recs++;
  }
  const daily = Array.from({ length: 30 }, (_, i) => {
    const d = new Date(Date.now() - (29 - i) * 864e5);
    return { date: d.toISOString().slice(0, 10), views: 0 };
  });
  for (const e of views) {
    const day = daily.find((d) => d.date === e.createdAt.toISOString().slice(0, 10));
    if (day) day.views++;
  }
  return { ...result, recs30: events.length - views.length, daily, perChart: Object.values(perChart).sort((a, b) => b.views - a.views) };
}
