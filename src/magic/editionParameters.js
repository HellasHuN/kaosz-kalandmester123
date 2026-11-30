import { formulas as granite } from "../granit/formulas.js";
import { calculate as graniteQuote } from "../granit/parameters.js";
import { catalog as scarlet, parameters as fireFields, quote as fireQuote, outcomeEffect as fireEffect } from "../scarlet/parameters.js";
import { emeraldParameter, resolveEmeraldFormula } from "../emerald/parameters.js";
import { catalog as golden } from "../arany/catalog.js";
import { fields as goldFields, quote as goldQuote } from "../arany/parameters.js";
import { formulas as silver } from "../ezust/formulas.js";
import { formulas as serpent } from "./kigyoko/formulas.js";
import { parameters as serpentUnits, boostFields, quote as serpentQuote, resistance } from "./kigyoko/parameters.js";
import { byId as black } from "../fekete-kodex/catalog.js";
import { parameterFields as blackFields, quote as blackQuote, fpLabel } from "../fekete-kodex/parameters.js";
import { azureCost, azureDuration } from "./azureParameters.js";
import { magicLimits, spellCost } from "../magiaSzabalyok.js";
import { spells } from "../varazslatAdatok.js";

const number = (key, label, min = 1, max, initial = min) => ({ key, label, min, max, initial });
const select = (key, label, options) => ({ key, label, options, initial: options[0]?.[0] });
const toggle = (key, label) => ({ key, label, checkbox: true, initial: false });
const keyed = entries => new Map(entries.map(entry => [entry.id, entry]));
const fire = keyed(scarlet);
const earth = keyed(granite);
const gold = keyed(golden);
const mind = keyed(serpent);
const silverSpells = spells.filter(spell => spell.codex === "Ezüst");
const rituals = [[0, "Rituálé nélkül"], [3, "10 perc"], [5, "1 óra"], [10, "1 nap"],
  [30, "1 hónap"], [50, "1 év"], [70, "10 év"], [90, "100 év"]];
const azureFields = {
  orveny: [number("diameter", "Örvény átmérője (m)"), number("minutes", "Hatóidő (perc)")],
  fagyasztas: [number("kilograms", "Jég tömege (kg)", 1, undefined, 10)],
  "oltalom-hidegtol-melegtol": [number("units", "Hatóidő (perc)", 1, 10), select("protection", "Oltalom", [["hideg", "Hidegtől"], ["meleg", "Melegtől"]])],
  varazskulacs: [number("units", "Napok"), select("difficulty", "KM által megállapított nehézség", [[3, "3"], [4, "4"]])],
  jeghid: [select("span", "Jéghíd hossza", [[20, "20 m"], [40, "40 m"], [60, "60 m"]])],
  "vizfagyasztas-olvasztas": [number("approvedEp", "Befektetett Ep", 1), select("phase", "Hatás", [["fagyasztás", "Fagyasztás"], ["olvasztás", "Olvasztás"]])],
  vizgat: [number("approvedEp", "Befektetett Ep", 18)],
};

function identity(spell) { return spell.id.split(":")[1]; }

function silverFields(spell, level) {
  return silver[identity(spell)]?.fields.map(field => {
    if (field.key === "linked") return { ...select("linked", field.label,
      silverSpells.filter(item => item.id !== spell.id).map(item => [item.id, item.name])), initial: field.initial };
    return { ...field, max: typeof field.max === "function" ? field.max(level) : field.max,
      options: field.options?.map(value => [value, value]) };
  }) ?? [];
}

export function editionFields(spell, level, values = {}) {
  const key = identity(spell);
  switch (spell.codex) {
    case "Azúr": return azureFields[key] ?? [];
    case "Skarlát": return fireFields(fire.get(spell.id)).map(field => ({ ...field, initial: field.options?.[0][0] ?? field.min }));
    case "Gránit": {
      const [label, min, max] = earth.get(spell.id)?.parameter ?? [];
      return [
        ...(label ? [number("quantity", label, min, key === "termekenyseg-termeketlenseg" ? level : max)] : []),
        ...(key === "agyagallatok" ? [toggle("extended", "Megnyújtott hatóidő")] : []),
        ...(key === "femtaszitas" ? [
          select("recipient", "Célpont", [["person", "Emberméretű lény"], ["object", "Tárgy"], ["other", "Eltérő méretű lény"]]),
          ...(values.recipient === "other" ? [number("approvedEp", "KM által jóváhagyott Ep")] : []),
        ] : []),
        ...(key === "homokvihar" ? [select("terrain", "Terep", [["normal", "Átlagos"], ["desert", "Sivatag"], ["sparse", "Kevés por"], ["water", "Víz vagy hó"]])] : []),
        ...(key === "termekenyseg-termeketlenseg" ? [select("recipient", "Célpont", [["person", "Személy"], ["area", "Terület"]]), toggle("reverse", "Fordított hatás")] : []),
      ];
    }
    case "Smaragd": {
      const parameter = emeraldParameter(spell);
      return [
        ...(parameter ? [{ ...parameter, key: "amount", initial: parameter.options?.[0][0] ?? parameter.min }] : []),
        ...(key === "huseges-or" ? [number("hoursMultiplier", "Hatóidő szorzója")] : []),
        ...(["orzok-teremtese", "tiltok-teremtese"].includes(key) ? [toggle("druidForest", "A druida saját erdejében")] : []),
      ];
    }
    case "Fekete": {
      const formula = black.get(key);
      if (!formula) return [];
      const normalize = (field, prefix = "") => ({ ...field, key: prefix + field.key,
        initial: field.options?.[0][0] ?? field.min });
      const fields = blackFields(formula);
      const curse = key === "ronto-szem" && black.get(values.curse ?? fields[0]?.options?.[0]?.[0]);
      return [...fields.map(field => normalize(field)),
        ...(curse ? blackFields(curse).map(field => normalize(field, "curse:")) : []),
        select("ritual", "Megszakítás nélküli rituálé", rituals),
        number("disruption", "Zavarás (célszámcsökkenés, csak KM)", 0, 99),
      ];
    }
    case "Ezüst": return silverFields(spell, level);
    case "Kígyókő": {
      const [label, max] = serpentUnits(mind.get(spell.id)) ?? [];
      return [
        ...(label ? [number("units", label, 1, max)] : []),
        ...(boostFields[key] ? [number("boost", "Erő szorzója", 1, boostFields[key])] : []),
        ...(key === "alom" ? [toggle("reach", "Kétszeres hatótávolság")] : []),
        ...(spell.type !== "önmagára ható" || key === "iszonyataura" ? [toggle("checkShield", "Célpont esszenciapajzsának elbírálása")] : []),
        ...(values.checkShield ? [number("shield", "Célpont esszenciapajzsa", 0, 999), number("shieldRoll", "Célpont k100 dobása", 1, 100)] : []),
        ...(key === "alyak-rozsaszirom-pecsetje" ? [select("variant", "Alkalmazás", [["seal", "Pecsét"], ["throw", "Eldobott szirom"]])] : []),
        ...(key === "alomuzes" ? [select("variant", "Az álom forrása", [["natural", "Közönséges álom"], ["magic", "Mágikus álom"], ["feign", "Tetszhalál"], ["stasis", "Sztázis"]]),
          ...(values.variant && values.variant !== "natural" ? [number("sourceEp", "Forrás Ep"), number("sourcePower", "Forrás ereje"), number("sourceDifficulty", "Forrás nehézsége", 1, 12)] : []),
        ] : []),
      ];
    }
    case "Arany": return gold.has(spell.id) ? Object.entries(goldFields(gold.get(spell.id), level, values))
      .map(([key, field]) => ({ key, ...field, options: field.values && Object.entries(field.values) })) : [];
    default: return [];
  }
}

function silverQuote(spell, form, values, level) {
  const formula = silver[identity(spell)];
  if (!formula) return spellCost(spell, form, values);
  const sized = typeof spell.difficulty !== "number";
  return {
    ep: sized ? values.ep : formula.rate ? formula.rate * values.units : spellCost(spell, form, values).ep,
    difficulty: sized ? (values.target === "Élőlény" ? 8 : 5) : spell.difficulty,
    duration: typeof formula.duration === "function" ? formula.duration(values, level) : formula.duration,
    effect: formula.effect?.(values), power: sized ? values.ep : spell.power,
  };
}

export function editionQuote(character, spell, form, context) {
  if (!context.editionRules) return undefined;
  const level = character.skills?.[form === "sacred" ? "Elhivatottság*" : "Mágiahasználat (akadémikus)"] ?? 0;
  const input = context.editionValues ?? {};
  const values = {};
  for (const field of editionFields(spell, level, input)) {
    const value = input[field.key] ?? field.initial;
    if (field.options && !field.options.some(([choice]) => choice === value)) return null;
    if (!field.options && !field.text && !field.checkbox &&
        (!Number.isFinite(value) || value < field.min || value > (field.max ?? Infinity) ||
          Math.abs((value - field.min) / (field.step ?? 1) - Math.round((value - field.min) / (field.step ?? 1))) > 1e-7)) return null;
    if (field.text && (typeof value !== "string" || value.length > 300)) return null;
    values[field.key] = value;
  }
  const key = identity(spell);
  if (spell.codex === "Azúr" && azureFields[key]) {
    const parameters = { ...context, ...values };
    const quote = azureCost(spell, form, parameters);
    return { ...quote, duration: quote.duration ?? azureDuration(spell, parameters, level) };
  }
  if (spell.codex === "Skarlát" && fire.has(spell.id)) {
    const formula = fire.get(spell.id);
    const quote = fireQuote(formula, values);
    return { ...quote, effect: fireEffect(formula, values, quote, level, magicLimits(character).zoneM) };
  }
  if (spell.codex === "Gránit" && earth.has(spell.id)) {
    if (values.recipient === "other" && !context.km) return null;
    return graniteQuote(earth.get(spell.id), values, level);
  }
  if (spell.codex === "Smaragd") return resolveEmeraldFormula(spell, values);
  if (spell.codex === "Fekete" && black.has(key)) {
    if (values.disruption > 0 && !context.km) return null;
    const inner = Object.fromEntries(Object.entries(values).filter(([key]) => key.startsWith("curse:"))
      .map(([key, value]) => [key.slice(6), value]));
    const quote = blackQuote(black.get(key), { ...values, inner }, { fp: character.currentFp });
    return { ...quote, modifier: values.ritual - values.disruption, embeddedModifier: -values.disruption, fpText: Number.isFinite(quote.fp) || typeof quote.fp === "object" ? fpLabel(quote.fp) : spell.fp };
  }
  if (spell.codex === "Ezüst") {
    if (key === "levitalas" && values.height > values.units * 10) return null;
    return silverQuote(spell, form, values, level);
  }
  if (spell.codex === "Kígyókő" && mind.has(spell.id)) {
    const quote = serpentQuote(mind.get(spell.id), {
      ...values, source: { ep: values.sourceEp, power: values.sourcePower, difficulty: values.sourceDifficulty },
    }, level);
    if (!quote || !values.checkShield || !Number.isFinite(quote.power)) return quote;
    const result = resistance(values.shield, values.shieldRoll, quote.power);
    const labels = { affected: "A pajzs nem védte ki", resisted: "A célpont ellenállt",
      reflected: "Tükröződés, KM-elbírálás", partial: "Részben kivédett hatás", pending: "KM-elbírálás szükséges" };
    return { ...quote, effect: `${labels[result.outcome]}${result.remaining == null ? "" : ` · célpont megmaradó pajzsa: ${result.remaining}`}` };
  }
  if (spell.codex === "Arany" && gold.has(spell.id)) return goldQuote(gold.get(spell.id), values, level);
  return undefined;
}
