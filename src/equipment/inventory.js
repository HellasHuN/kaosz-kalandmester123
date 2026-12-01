import { catalog, formatStat, labels, readEquipment, validEquipmentStat, validQuantity } from "../felszerelesSzerkesztes.js";

const fold = (text) => text.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase("hu");

export const zones = [
  ["Fej", 50, 12], ["Nyak", 50, 23], ["Mellkas", 50, 38],
  ["Jobb felkar", 32, 33], ["Bal felkar", 68, 33],
  ["Jobb alkar", 27, 47], ["Bal alkar", 73, 47],
  ["Jobb kéz", 24, 58], ["Bal kéz", 76, 58],
  ["Jobb láb", 43, 75], ["Bal láb", 57, 75],
];
export const zoneNames = zones.map(([name]) => name);

export function inventoryRows(equipment) {
  return readEquipment(equipment ?? undefined).items;
}

export function unitMass(entry) {
  const mass = catalog.get(entry.catalogId)?.stats?.massKg;
  if (!Array.isArray(mass)) return mass ?? null;
  const value = entry.values?.massKg;
  return validEquipmentStat("massKg", value, ...mass) ? Number(value) : null;
}

export function equipmentMass(rows) {
  return rows.reduce(({ total, incomplete }, entry) => {
    const mass = unitMass(entry);
    if (!validQuantity(entry.quantity) || mass == null) return { total, incomplete: true };
    return { total: total + mass * Number(entry.quantity), incomplete };
  }, { total: 0, incomplete: false });
}

function totalMass(entry) {
  const mass = unitMass(entry);
  return mass == null || !validQuantity(entry.quantity) ? -1 : mass * Number(entry.quantity);
}

export function filterRows(rows, search, kind, possession, sort) {
  const query = fold(search.trim());
  const visible = rows.filter(entry => {
    const item = catalog.get(entry.catalogId);
    if (kind !== "all" && item?.kind !== kind) return false;
    if (possession === "worn" && entry.equipped !== true) return false;
    if (possession === "owned" && entry.equipped === true) return false;
    return fold(item?.name ?? entry.catalogId).includes(query);
  });
  if (sort === "quantity") return visible.sort((a, b) => Number(b.quantity) - Number(a.quantity));
  if (sort === "mass") return visible.sort((a, b) => totalMass(b) - totalMass(a));
  if (sort === "name") return visible.sort((a, b) =>
    (catalog.get(a.catalogId)?.name ?? a.catalogId).localeCompare(catalog.get(b.catalogId)?.name ?? b.catalogId, "hu"));
  return visible;
}

export function validateEntry(entry, { kmMode = false, previous } = {}) {
  if (!validQuantity(entry.quantity)) return "A mennyiség pozitív egész szám legyen.";
  const stats = catalog.get(entry.catalogId)?.stats ?? {};
  for (const [key, range] of Object.entries(stats)) {
    if (!Array.isArray(range)) continue;
    const value = entry.values?.[key];
    if (value == null || value === "") return `Add meg ezt az értéket: ${labels[key] ?? key}.`;
    if (value === previous?.values?.[key] || (kmMode && Number.isFinite(Number(value)))) continue;
    if (!validEquipmentStat(key, value, ...range)) return `${labels[key] ?? key}: a megengedett tartomány ${range.map(formatStat).join("–")}.`;
  }
  return "";
}
