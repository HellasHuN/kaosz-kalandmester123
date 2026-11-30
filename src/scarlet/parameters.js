import { spells } from "../varazslatAdatok.js";
import { effects } from "./effects.js";

const slug = spell => spell.id.slice("official:".length);
export const catalog = spells.filter(spell => spell.codex === "Skarlát").map(spell => ({
  ...spell,
  castTime: /^\d+$/u.test(spell.castTime) ? spell.castTime + " szegmens" : spell.castTime,
  ep: slug(spell) === "tuzgolyo"
    ? {...spell.ep, step: 1, label: "Legalább 30 Ep"}
    : spell.ep,
  slug: slug(spell),
  effect: effects[slug(spell)],
}));

const unitsBySpell = {
  fellobbanas: [5, "Növelési lépések"],
  tuznyil: [5, "Sebzéskockák (d6)"],
  "hideg-tuz": [10, "Átmérő (méter)"],
  tuzbillog: [32, "Érintések"],
  tuziranyitas: [2, "Elmozdulás (méter)"],
  "hivogato-langok": [5, "Öt Ep-es egységek"],
  "az-elet-tuze": [2, "Pótlandó Fp"],
};
const integer = (value, min, max = Number.MAX_SAFE_INTEGER) =>
  Number.isSafeInteger(value) && value >= min && value <= max;

export function parameters(spell) {
  if (spell.ep.kind === "targetVariant") return [{key: "other", label: "Célpont", options: [[false, "Önmaga"], [true, "Más személy"]]}];
  if (spell.slug === "taszito-langok") return [{key: "ep", label: "Változat", options: [[35, "Alap (35 Ep)"], [70, "Fejlesztett (70 Ep)"]]}];
  if (spell.ep.kind === "approvedEp") return [{key: "ep", label: "Befektetett Ep", min: spell.ep.min, step: spell.ep.step}];
  const fields = [];
  if (spell.ep.kind === "perUnit" || unitsBySpell[spell.slug]) {
    fields.push({key: "units", label: unitsBySpell[spell.slug]?.[1] ?? spell.ep.unit, min: 1, max: spell.slug === "langcsapok" ? 5 : undefined});
  }
  if (spell.slug === "tuziranyitas") fields.push({key: "size", label: "Láng mérete (fáklyányi)", min: 1});
  return fields;
}

export function quote(spell, {units = 1, size = 1, ep = spell.ep.min ?? 35, other = false} = {}) {
  let cost = null;
  let difficulty = spell.difficulty;
  let power = spell.power;
  const {kind, amount, min, step} = spell.ep;
  if (kind === "fixed") cost = amount;
  if (kind === "targetVariant" && typeof other === "boolean") {
    ({ep: cost, difficulty} = spell.ep[other ? "other" : "self"]);
    power = other ? 50 : 20;
  }
  if (kind === "approvedEp" && integer(ep, min) && (ep - min) % step === 0) cost = ep;
  if (kind === "perUnit" && integer(units, 1, spell.slug === "langcsapok" ? 5 : undefined)) cost = amount * units;
  const unit = unitsBySpell[spell.slug]?.[0];
  if (unit && integer(units, 1) && integer(size, 1)) cost = unit * units * (spell.slug === "tuziranyitas" ? size : 1);
  if (spell.slug === "taszito-langok" && [35, 70].includes(ep)) {
    cost = ep;
    power = ep === 70 ? 76 : 38;
  }
  if (spell.slug === "tuzgat" && cost !== null) power = 30 + (cost - 18) / 2;
  return {ep: integer(cost, 1) ? cost : null, difficulty, power};
}

export function outcomeEffect(spell, inputs, price, level, zone) {
  const units = inputs.units ?? 1;
  const details = {
    tuzgolyo: `${price.ep} Fp 10 méteren belül, 2d10 Fp 10–20 méteren.`,
    tuznyil: `${units}d6 Fp találat esetén, kitérés és mágikus ellenállás előtt.`,
    fellobbanas: `${units + 1}-szeres lángméret és ${30 * level} szegmens.`,
    tuzgat: `${price.power} Erő és ${100 * level} szegmens.`,
    "tuztol-vedo-varazs": `${units} perc védelem.`,
    "izzo-tenyer": `${units * 100} szegmens.`,
    "izzo-tekintet": `${units * 10} szegmens.`,
    "hideg-tuz": `${units} m átmérő és ${units} perc.`,
    langkard: `${units * 50} szegmens.`,
    langpenge: `${units * 50} szegmens.`,
    tuzaura: `${units * 50} szegmens.`,
    "suttogo-langok": `${50 * level} mérföld és ${2 * level} perc.`,
    tuzfal: `Legfeljebb ${level} m széles.`,
    tuzketrec: `${10 * level} perc.`,
    tuzbillog: `${units} jel.`,
    tuzsereg: `${6 * level} tűzmanó.`,
    tuzgyuru: `${25 * level} szegmens.`,
    femizzitas: `${50 + 10 * level} szegmens.`,
    tuziranyitas: `${units} m elmozdulás, ${inputs.size ?? 1} fáklyányi láng, ${10 * level} perc.`,
    langcsapok: `${units} csáp, ${level}/${Math.floor(level / 2)} támadó/védőszint, ${20 * level} szegmens.`,
    "ostest-tuz": `${100 * level} szegmens.`,
    szikraeso: `30 szegmens felhőképződés, majd ${25 * level} szegmens zápor.`,
    "izzo-eso": `30 szegmens felhőképződés, majd ${25 * level} szegmens zápor.`,
    tuzcsapas: `${level}d10 Fp, legfeljebb ${zone / 2} m távolságban.`,
    "taszito-langok": price.ep === 70 ? "20 m sugár, belül 9d10, kívül 4d10 Fp." : "10 m sugár, 4d10 Fp.",
    "hivogato-langok": `KM dönt a hatóidőről: a leírás szerint ${units} percig nézik a lángot, a mező szerint ${price.ep / 10} perc.`,
    langtenger: `${25 * level} szegmens.`,
    "ovo-lang": `${level} m hatótáv, ${30 * level} szegmens.`,
    "pusztito-langforgeteg": `${10 * level} szegmens.`,
    "az-elet-tuze": `Legfeljebb ${units} elvesztett saját Fp pótlása.`,
  };
  return details[spell.slug] ? details[spell.slug] + " " + spell.effect : spell.effect;
}
