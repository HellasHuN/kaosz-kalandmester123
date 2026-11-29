import { spellCost } from "../../magiaSzabalyok.js";

function positiveInteger(value) {
  return Number.isSafeInteger(value) && value > 0;
}

export function azureCost(spell, form, context = {}) {
  switch (spell.id) {
    case "official:orveny": {
      // Alapkönyv, 195. o.
      const { diameter = 1, minutes = 1 } = context;
      const breakdown = [14, 14 * (diameter - 1), 14 * (minutes - 1)];
      const ep = breakdown.reduce((total, part) => total + part, 0);
      if (!positiveInteger(diameter) || !positiveInteger(minutes) || !positiveInteger(ep)) {
        return { ep: null, difficulty: spell.difficulty };
      }
      return { ep, difficulty: spell.difficulty, duration: `${minutes} perc`,
        effect: `${diameter} méter átmérőjű örvény`, breakdown };
    }
    case "official:fagyasztas": {
      // Alapkönyv, 195. o.
      const kilograms = context.kilograms ?? 10;
      const ep = 25 * Math.ceil(kilograms / 10);
      return { ep: Number.isFinite(kilograms) && kilograms > 0 && positiveInteger(ep) ? ep : null,
        difficulty: spell.difficulty };
    }
    case "official:oltalom-hidegtol-melegtol":
      // Alapkönyv, 192. o.
      if (context.units > 10) return { ep: null, difficulty: spell.difficulty };
      return { ...spellCost(spell, form, context), duration: `${context.units} perc`,
        effect: `Oltalom ${context.protection === "meleg" ? "melegtől" : "hidegtől"}` };
    case "official:varazskulacs": {
      // Alapkönyv, 192. o. A két megadott nehézség kiválasztását a KM tisztázza.
      const difficulty = Number(context.difficulty);
      return { ...spellCost(spell, form, context),
        difficulty: context.km && [3, 4].includes(difficulty) ? difficulty : null,
        duration: `${24 * (context.units ?? 1)} óra` };
    }
    case "official:jeghid": {
      const span = context.span ?? 20;
      const width = { 20: 3, 40: 2, 60: 1 }[span];
      return { ...spellCost(spell, form, context), ep: width ? 65 : null,
        effect: `${span} méter hosszú, ${width} méter széles jéghíd` };
    }
    case "official:vizfagyasztas-olvasztas": {
      const cost = spellCost(spell, form, context);
      return { ...cost, effect: `${context.phase ?? "fagyasztás"} · ${2 * (cost.ep ?? 0)} cm sugarú gömb` };
    }
    case "official:vizgat": {
      const cost = spellCost(spell, form, context);
      return { ...cost, effect: `Vízgát · ${30 + ((cost.ep ?? 18) - 18) / 2} erő` };
    }
    default:
      break;
  }
  return spellCost(spell, form, context);
}

export function classifyAzureRoll(roll, target) {
  if (!positiveInteger(roll) || roll > 100 || !Number.isInteger(target) || target < 0 || target > 100) return null;
  if (roll === 100) return "critical-failure";
  if (roll === 1 && target > 1) return "critical-success";
  if (roll <= target) return "success";
  return roll - target >= 30 ? "backlash" : "failure";
}

export function azureDuration(spell, context, level) {
  const perLevel = spell.duration.match(/^(\d+) (\S+)\s*\/mágiahasználat szint$/u);
  if (perLevel) return `${Number(perLevel[1]) * level} ${perLevel[2]}`;
  const perEp = spell.duration.match(/^(\d+) (\S+)\s*\/\s*\d+ Ep$/u);
  if (perEp && positiveInteger(context.units)) return `${Number(perEp[1]) * context.units} ${perEp[2]}`;
  return spell.duration;
}
