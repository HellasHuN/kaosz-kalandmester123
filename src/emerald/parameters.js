import { spells } from "../varazslatAdatok.js";

export const emeraldSpells = spells.filter(spell => spell.codex === "Smaragd");

const counts = {
  "keregbor": [12, "100 szegmens"],
  "zold-langok": [6, "csóva"],
  "huseges-or": [5, "négyzetméter"],
};

const options = {
  "emberre-formazas": [[1, "1 nap"], [10, "10 nap"]],
  "csodabogyo": [[1, "1 napig eltartható"], [7, "1 hétig eltartható"]],
  "pokhalo": [[10, "10 perc"], [50, "maradandó"]],
};

export function emeraldParameter(spell) {
  const id = spell.id.slice("official:".length);
  if (options[id]) return { label: "Változat", options: options[id] };
  if (id === "villamhivas") return { label: "Saját Ep-hozzájárulás", min: 30, max: 70 };
  if (id === "eletadas") return { label: "Átmérő méterben", min: 10 };
  if (id === "medvemancs") return { label: "Sebzésszorzó", min: 6, max: 10 };
  if (id === "kigyoszem" || id === "erdoszellem") return { label: "Hatóidő duplázásainak száma", min: 0, max: 49 };
  if (id === "nyomtalan-seta") return { label: "Hatóidő szorzója", min: 1 };
  if (id === "rovarok-uralma") return { label: "Hatóidő szorzója", min: 1, max: 3 };
  if (spell.ep.kind === "perUnit" || counts[id]) {
    return { label: `Egységek száma (${counts[id]?.[1] ?? spell.ep.unit})`, min: 1 };
  }
  return null;
}

// KÁOSZ alapkönyv, második elektronikus kiadás, 201–213. o.
// A visszaadott adatok a formula paraméterei. A létrehozási próba és
// a helyzeti következmények ettől külön szabályok szerint értékelendők.
export function resolveEmeraldFormula(spell, context = {}) {
  if (spell.codex !== "Smaragd" || spell.deityOnly) return null;
  const id = spell.id.slice("official:".length);
  const parameter = emeraldParameter(spell);
  const amount = context.amount ?? parameter?.min ?? parameter?.options?.[0][0];
  if (parameter?.options && !parameter.options.some(([value]) => value === amount)) return null;
  if (parameter && !parameter.options &&
      (!Number.isSafeInteger(amount) || amount < parameter.min || amount > (parameter.max ?? Infinity))) return null;

  const base = { ep: spell.ep.amount, difficulty: spell.difficulty, power: spell.power, duration: spell.duration };
  switch (id) {
    case "szent-liget":
      return { ...base, ep: 70, divineEp: 50000 };
    case "villamhivas":
      return { ...base, ep: amount };
    case "orzok-teremtese":
    case "tiltok-teremtese":
      return context.druidForest
        ? { ...base, ep: base.ep / 2, difficulty: base.difficulty / 2, range: "az egész druidaerdő" }
        : base;
    case "eletadas":
      return { ...base, ep: 60 + (amount - 10) * 10, difficulty: 5 + amount - 10, area: `${amount} méter átmérőjű kör` };
    case "emberre-formazas":
      return { ...base, ep: amount === 1 ? 55 : 110, difficulty: amount === 1 ? 8 : 10, duration: `${amount} nap` };
    case "nyomtalan-seta":
    case "rovarok-uralma": {
      const ep = base.ep * amount;
      const duration = id === "nyomtalan-seta" ? `${10 * amount} perc` : `${50 * amount} szegmens`;
      return Number.isSafeInteger(ep) ? { ...base, ep, duration } : null;
    }
    case "kigyoszem":
    case "erdoszellem": {
      const snake = id === "kigyoszem";
      const multiplier = 2 ** amount;
      const ep = (snake ? 10 : 25) * multiplier;
      const duration = snake ? `${30 * multiplier} szegmens` : `${10 * multiplier} perc`;
      return Number.isSafeInteger(ep) ? { ...base, ep, difficulty: 5 + amount, duration } : null;
    }
    case "medvemancs":
      return { ...base, ep: 40 + (amount - 6) * 5, difficulty: 2 + amount - 6, power: amount };
    case "keselyuszarny":
      return { ...base, ep: 60, earlyTerminationEp: 20 };
    case "seblevel":
      return { ...base, ep: 40 };
    case "csodabogyo":
      return { ...base, ep: amount === 1 ? 15 : 30, shelfLife: `${amount} nap` };
    case "pokhalo":
      return { ...base, ep: amount, duration: amount === 10 ? "10 perc" : "maradandó" };
    default:
      break;
  }
  if (counts[id]) {
    const [price, unit] = counts[id];
    const multiplier = id === "huseges-or" ? context.hoursMultiplier ?? 1 : 1;
    if (!Number.isSafeInteger(multiplier) || multiplier < 1) return null;
    const ep = price * amount * multiplier;
    if (!Number.isSafeInteger(ep)) return null;
    return {
      ...base, ep,
      ...(id === "keregbor" && { duration: `${100 * amount} szegmens` }),
      ...(id === "huseges-or" && { area: `${amount} ${unit}`, duration: `${2 * multiplier} óra` }),
    };
  }
  if (spell.ep.kind === "perUnit") {
    const [scale, unit] = /^(\d+) /u.test(spell.ep.unit)
      ? spell.ep.unit.split(" ", 2) : [1, spell.ep.unit];
    const ep = spell.ep.amount * amount;
    return Number.isSafeInteger(ep) ? { ...base, ep, duration: `${Number(scale) * amount} ${unit}` } : null;
  }
  return spell.ep.kind === "fixed" ? base : null;
}
