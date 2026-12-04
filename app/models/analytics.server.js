import db from "../db.server";

export async function getAnalytics(shop, advanced, days = 30) {
  const safeDays = [7, 30, 90].includes(Number(days)) ? Number(days) : 30;
  await db.analyticsEvent.deleteMany({
    where: { shop, createdAt: { lt: new Date(Date.now() - 90 * 864e5) } },
  });

  const sinceRange = new Date(Date.now() - safeDays * 864e5);
  const since7 = new Date(Date.now() - 7 * 864e5);
  const since30 = new Date(Date.now() - 30 * 864e5);

  const events = await db.analyticsEvent.findMany({
    where: { shop, createdAt: { gte: sinceRange } },
    select: { type: true, chartId: true, productId: true, createdAt: true },
    take: 50000,
  });

  const views = events.filter((e) => e.type === "VIEW");
  const result = {
    days: safeDays,
    viewsRange: views.length,
    views7: views.filter((e) => e.createdAt >= since7).length,
    views30: views.filter((e) => e.createdAt >= since30).length,
  };
  if (!advanced) return result;

  const [charts, assignments] = await Promise.all([
    db.sizeChart.findMany({ where: { shop }, select: { id: true, name: true } }),
    db.chartAssignment.findMany({ where: { shop }, select: { productId: true, productTitle: true } }),
  ]);

  const names = Object.fromEntries(charts.map((c) => [c.id, c.name]));
  const productTitles = Object.fromEntries(assignments.map((a) => [a.productId, a.productTitle]));

  const perChart = {};
  const perProduct = {};
  for (const e of events) {
    if (e.chartId) {
      perChart[e.chartId] ||= { name: names[e.chartId] || "Deleted chart", views: 0, recs: 0 };
      if (e.type === "VIEW") perChart[e.chartId].views++;
      else perChart[e.chartId].recs++;
    }
    if (e.productId && e.type === "VIEW") {
      perProduct[e.productId] ||= {
        title: productTitles[e.productId] || e.productId.split("/").pop(),
        views: 0,
      };
      perProduct[e.productId].views++;
    }
  }

  const daily = Array.from({ length: safeDays }, (_, i) => {
    const d = new Date(Date.now() - (safeDays - 1 - i) * 864e5);
    return { date: d.toISOString().slice(0, 10), views: 0 };
  });
  const dailyMap = Object.fromEntries(daily.map((d) => [d.date, d]));
  for (const e of views) {
    const day = dailyMap[e.createdAt.toISOString().slice(0, 10)];
    if (day) day.views++;
  }

  return {
    ...result,
    recsRange: events.length - views.length,
    daily,
    perChart: Object.values(perChart).sort((a, b) => b.views - a.views),
    perProduct: Object.values(perProduct).sort((a, b) => b.views - a.views).slice(0, 10),
  };
}
