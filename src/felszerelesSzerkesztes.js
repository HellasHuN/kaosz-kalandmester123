import { felszereles } from "./felszerelesAdatok.js";

const emptyEquipment = { items: [], notes: "" };
export const catalog = new Map(felszereles.map((item) => [item.id, item]));
export const labels = {
  speed: "Gyorsaság", preparation: "Előkészítés (szegmens)", strength: "Erő",
  rangeM: "Lőtáv (m)", massKg: "Tömeg (kg)", armorLevel: "Vértszint", protection: "Védett testrész",
  speedModifier: "GyM", minDamageSp: "Minimális sebzés (Sp)",
  conditionalStrength: "Feltételes fegyvererő", meleeSpeedModifier: "Közelharci GyM",
  oneHandMinStrength: "Egykezes használathoz szükséges Erő", requiredStrength: "Szükséges Erő",
};
const numberFormat = new Intl.NumberFormat("hu-HU");

export function formatStat(value) {
  return typeof value === "number" ? numberFormat.format(value) : value;
}

export function readEquipment(equipment = emptyEquipment) {
  if (Array.isArray(equipment.items)) return equipment;

  return {
    ...equipment,
    items: Object.entries(equipment.items ?? {}).map(([catalogId, quantity]) => ({
      id: catalogId, catalogId, quantity, values: {},
    })),
  };
}

export function variableStats(item) {
  return Object.entries(item?.stats ?? {}).filter(([, value]) => Array.isArray(value));
}

export function validQuantity(quantity) {
  const value = Number(quantity);
  return Number.isSafeInteger(value) && value >= 1;
}

export function validEquipmentStat(key, raw, min, max) {
  const value = Number(raw);
  return raw != null && raw !== "" && Number.isFinite(value) && value >= min && value <= max &&
    (key === "massKg" || Number.isInteger(value));
}
