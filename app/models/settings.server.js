import db from "../db.server";

export const getSettings = (shop) =>
  db.shopSettings.upsert({ where: { shop }, update: {}, create: { shop } });

export const saveSettings = (shop, data) =>
  db.shopSettings.update({ where: { shop }, data });
