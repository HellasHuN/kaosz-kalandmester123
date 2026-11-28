import { spellCost } from "../magiaSzabalyok.js";
import { percentileResult } from "../teszt/trials.js";
import { spells } from "../varazslatAdatok.js";

// KÁOSZ Szerepjáték, második elektronikus kiadás, 199–201. o.
const rules = {
  "legkozpont": {
    effect: "A következő, eltérő légvarázslat kiindulópontja a zónán belül kiválasztott szabad levegőbe kerül. Zárt térben vagy tüdőben lévő levegő nem választható. A két formula egy cselekedet.",
  },
  "vakito-feny": {
    effect: "A tenyérből induló villanás 90°-os tartományban éri az odanéző, védtelen szemű célpontokat. Sikertelen mágiaellenálláskor 100 szegmensnyi vakságot okoz, fényérzékeny lényeknél hosszabb ideig is tarthat.",
  },
  "fantomlampas": {
    input: { label: "Hatóidő percben" },
    effect: "Mozgatható fény, amely 2 méter átmérőjű területet világít be, és a varázslótól legfeljebb 20 méterre távolodhat.",
  },
  "a-lelegzo-erdo-fuvallata": {
    input: { label: "Hatóidő percben", base: 12, stepEp: 6 },
    effect: "A varázsló körüli 10 méteres körzetből eltűnik a légszennyeződés és a légméreg. A hatóidő alatt szag és légméreg sem jut be.",
  },
  "rozsdacsapas": {
    input: { label: "Fém tömege dekagrammban", unitEp: 1 },
    effect: "A természetes úton rozsdásodó célpontot maradandóan korrodálja a megfizetett tömeg erejéig. Nagyobb tárgyon a külső réteg rozsdásodik először.",
  },
  "energiakorbacs": {
    input: { label: "Többletsebzés (Fp)", base: 20, unitEp: 1 },
    effect: "A 3–3,5 méteres energiakorbács támadó- és védőszintje a Mágiahasználat szintje. Fegyversebessége a varázsló alapgyorsaságának fele, találatkor 1-es sebzésszorzó és a választott többletsebzés érvényesül. Fém ellen rendkívül kedvező, a hosszú fanyelű szálfegyver mögötti cél ellen rendkívül hátrányos a találat. A villám sújtotta fa szilánkját végig kézben kell tartani. A varázsló ártalmatlanul használhatja kapaszkodásra, más önkéntes érintéskor maximális veszteséget szenved.",
  },
  "elterito-aura": {
    effect: "A célpont körüli erőtér 50% eséllyel eltéríti a kilőtt és lehulló anyagi lövedékeket. Tömeghatáskor a célszemélyt érő eredeti hatás feleződik.",
  },
  "csendgomb": {
    input: { label: "Gömb sugara méterben", unitEp: 10, max: 5 },
    effect: "A gömb határán sem kifelé, sem befelé nem jut át hang. Belül a szókomponenses varázslatok használhatatlanok. Tárgyhoz vagy lényhez kötve a gömb vele mozog. Sikeres mágikus ellenállás meghiúsítja a hatást, az Ep elvész.",
  },
  "villamcsapas": {
    effect: "A kijelölt irányban kilövellt villám közvetlen találata 15d6 Fp-veszteséget okoz. A természetes villámhoz hasonlóan gyújthat és megsüketítheti a közelben állókat. Megfelelő földelés elvezeti az energiáját.",
  },
  "szelcsend": {
    input: { label: "Hatóidő", choices: [18, 36] },
    effect: "Egy 10 méter sugarú gömbön belül lecsillapítja a szelet. A mágikus szél erejéből 25 levonódik. Eső és villám ellen nem véd. 18 Ep-ért egy, 36 Ep-ért három órán át tart.",
  },
  "szikrazapor": {
    effect: "A tenyérből kiáradó szikrák legfeljebb 10 méterig terjednek. Találatkor 2d10 Fp-veszteséget okoznak, fémet viselő célpontnál automatikusan a maximumot.",
  },
  "villamlo-szem": {
    input: { label: "Villámok száma", unitEp: 5, max: 4 },
    effect: "Legfeljebb négy, külön célpontokra is irányítható villám lőhető ki 20 méterig, egyenként 4 Fp-veszteséggel. Az aktiváláshoz békaszemet kell lenyelni. A varázsló közben más cselekedeteket is végezhet.",
  },
  "repules": {
    input: { label: "Hatóidő percben" },
    effect: "A célpont függőlegesen vagy vízszintesen, 10 m/s sebességgel repülhet. Önmagára 5 Ep/perc az ár, a vitt teherre a normál emelési korlát érvényes. Más célpontért bruttó 100 kg-ig 10, 150 kg-ig 20, 200 kg-ig 40 Ep/perc fizetendő. Ennél nehezebb másik célpont nem reptethető.",
  },
  "gombvillam": {
    input: { label: "Gömbvillámok száma", unitEp: 50 },
    effect: "A zónán belül 1 m/s sebességgel irányítható, 30 cm átmérőjű gömb egy lénytől 1 méteren belül kisül és eloszlik. A kisülés 40 Fp-veszteséget okoz, esszenciapajzs-próba tehető. Az elektromosságra immunis lény sértetlen.",
  },
  "forgoszel": {
    effect: "Mágiahasználati szintenként egy 2 méter átmérőjű tölcsér keletkezik. Indulási helyén 2d10 Fp-veszteséget okoz, majd a kijelölt irányban haladva elragadja az útjába kerülőket. Sikeres esszenciapajzs-próba ezt kivédi. Az elragadott célpont 10 perc múlva 10d10 + 20 méterről zuhan le. A tölcsér elhagyhatja a zónát, belsejében alig lehet cselekedni. A komponens légsárkány pikkelye.",
  },
  "ostest-leg": {
    effect: "A varázsló felszerelésével együtt légelementálhoz hasonlóvá válik. Mágikus fegyver, természetes tűz és mágia sebezheti; a Skarlát kódex dupla sebzést okoz, az Alabástrom kódex hatásaira immunis. Repülhet, szűk réseken fér át, átszáguldása 2d10 Fp-veszteséget okoz. Sebessége tízszeres, nincs kezdeményező dobás, aktuális Ep-je átmenetileg megduplázódik, szellemi képességei felerősödnek. Visszaalakulása után két napig tízszeres a táplálékigénye, elégtelen élelem esetén éhen hal.",
  },
};

export const airSpells = spells.filter(spell => spell.codex === "Alabástrom").map(spell => ({
  ...spell,
  ...rules[spell.id.slice("official:".length)],
}));

export function airCost(spell, value, target) {
  const { input } = spell;
  if (!input) return spellCost(spell, "academic").ep;
  if (!Number.isSafeInteger(value) || value < 1 || value > (input.max ?? Number.MAX_SAFE_INTEGER)) return null;
  if (spell.ep.kind === "flight" && (
    typeof target?.self !== "boolean" || (!target.self && (!Number.isFinite(target.kg) || target.kg <= 0))
  )) return null;

  let ep;
  if (input.choices) ep = input.choices[value - 1];
  else if (input.stepEp) ep = input.base + (value - 1) * input.stepEp;
  else if (input.unitEp) ep = (input.base ?? 0) + value * input.unitEp;
  else ep = spellCost(spell, "academic", { units: value, target }).ep;
  return Number.isSafeInteger(ep) ? ep : null;
}

// Alapkönyv, 160., 166–167. o. A visszahatás a kritikus rontástól független.
export function airTrialOutcome(target, roll) {
  const outcome = percentileResult(target, roll);
  if (outcome === "success" && roll === 1) return "critical-success";
  if (outcome === "failure" && roll - target >= 30) return "backlash";
  return outcome;
}

export function airDuration(spell, value, level) {
  switch (spell.id) {
    case "official:fantomlampas":
    case "official:a-lelegzo-erdo-fuvallata":
    case "official:repules":
      return `${value} perc`;
    case "official:szelcsend":
      return value === 2 ? "3 óra" : "1 óra";
    case "official:elterito-aura":
      return level ? `${20 * level} szegmens` : spell.duration;
    case "official:ostest-leg":
      return level ? `${100 * level} szegmens` : spell.duration;
    default:
      return spell.duration;
  }
}
